import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import type { FastifyInstance, preHandlerAsyncHookHandler } from 'fastify';
import { catalogIdSchema } from '@simulation-academy/content-schema';
import type { Catalog } from '@simulation-academy/content-schema';
import type { WorkshopSimulation } from '@simulation-academy/domain';
import { z } from 'zod';
import type { EditorialContent } from '../content/editorial.ts';
import { findSimulation } from './routes.ts';

const bindingsSchema = z.array(
  z.strictObject({
    userId: z.uuid(),
    experienceId: catalogIdSchema,
    projectId: catalogIdSchema,
    target: z.enum(['web', 'native']),
  }),
);

export async function loadSimulationBindings(path?: string) {
  if (!path) return [];
  const bindings = bindingsSchema.parse(
    JSON.parse(await readFile(path, 'utf8')),
  );
  const keys = new Set(
    bindings.map(({ userId, experienceId }) => `${userId}/${experienceId}`),
  );
  if (keys.size !== bindings.length)
    throw new Error(
      'Une expérience ne peut avoir qu’un projet personnel par compte.',
    );
  return bindings;
}
export type SimulationBinding = z.infer<typeof bindingsSchema>[number];

export function simulationAccess(
  bindings: readonly SimulationBinding[],
  editorial?: EditorialContent,
) {
  const personal = new Map<string, Set<string>>();
  const demos = new Map<string, Set<string>>();
  for (const { userId, projectId } of bindings) {
    const owners = personal.get(projectId) ?? new Set<string>();
    owners.add(userId);
    personal.set(projectId, owners);
  }
  for (const entry of editorial?.values() ?? []) {
    if (entry.status !== 'published') continue;
    for (const { projectId, commit, preparation } of entry.lesson.simulations) {
      if (!commit || preparation) continue;
      const versions = demos.get(projectId) ?? new Set<string>();
      versions.add(commit);
      demos.set(projectId, versions);
    }
  }
  return (userId: string, projectId: string, commit?: string) =>
    !personal.has(projectId) ||
    personal.get(projectId)!.has(userId) ||
    (commit !== undefined && demos.get(projectId)?.has(commit) === true);
}

export function registerWorkshopSimulations(
  app: FastifyInstance,
  requireUser: preHandlerAsyncHookHandler,
  catalog: Catalog,
  editorial: EditorialContent | undefined,
  root: string | undefined,
  bindings: readonly SimulationBinding[],
) {
  async function resolve(
    id: string,
    commit?: string,
  ): Promise<WorkshopSimulation> {
    if (!root) return { state: 'absent' };
    const project = await findSimulation(root, id);
    const sha = commit ?? project?.latest;
    const version = sha ? project?.versions[sha] : undefined;
    if (!version) return { state: 'absent' };
    const entry = await stat(
      join(root, id, version.commit, 'files', version.entrypoint),
    ).catch(() => undefined);
    if (
      !entry?.isFile() ||
      entry.size !== version.files[version.entrypoint]?.size
    )
      return { state: 'unavailable' };
    return {
      state: 'available',
      artifact: { id, commit: version.commit, digest: version.digest },
    };
  }

  app.get(
    '/api/lab/:id/simulations',
    { preHandler: requireUser },
    async (request, reply) => {
      const id = catalogIdSchema.safeParse(
        (request.params as { id: string }).id,
      );
      const entry = id.success ? editorial?.get(id.data) : undefined;
      if (
        !id.success ||
        !catalog.experiments.some(({ id: nodeId }) => nodeId === id.data) ||
        (entry && entry.status !== 'published')
      )
        return reply.code(404).send();
      const reference = entry?.lesson.simulations.find(
        ({ commit, preparation }) => commit && !preparation,
      );
      const personal = bindings.find(
        ({ userId, experienceId }) =>
          userId === request.sessionUser!.id && experienceId === id.data,
      );
      return {
        demo: reference
          ? await resolve(reference.projectId, reference.commit)
          : { state: 'absent' },
        personal:
          personal?.target === 'native'
            ? { state: 'native-only' }
            : personal
              ? await resolve(personal.projectId)
              : { state: 'absent' },
      };
    },
  );
}
