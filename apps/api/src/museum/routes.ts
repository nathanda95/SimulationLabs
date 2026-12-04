import { catalogIdSchema } from '@simulation-academy/content-schema';
import type { Catalog } from '@simulation-academy/content-schema';
import { computeProgress } from '@simulation-academy/domain';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type {
  FastifyInstance,
  FastifyRequest,
  preHandlerAsyncHookHandler,
} from 'fastify';
import { z } from 'zod';
import { userRepository } from '../db/repository.ts';
import { findSimulation } from '../simulations/routes.ts';
import { measurementsSchema } from './measurements.ts';
import { museumCaptureSchema } from './capture.ts';
import { museumArtifactSchema } from './artifact.ts';
import { museumRepository } from './repository.ts';

const fields = z.strictObject({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(2000),
});
const options = fields.extend({
  tags: z
    .array(z.string().trim().min(1).max(32))
    .max(12)
    .transform((tags) => [...new Set(tags)]),
  artifact: museumArtifactSchema.nullable(),
  measurements: measurementsSchema,
  capture: museumCaptureSchema.optional(),
});
const create = options.extend({
  tags: options.shape.tags.default([]),
  artifact: options.shape.artifact.default(null),
  measurements: measurementsSchema.default([]),
  description: fields.shape.description.default(''),
  experimentId: catalogIdSchema,
});
const edit = options.partial().refine((value) => Object.keys(value).length > 0);
const identifier = z.strictObject({ id: z.uuid() });
const invalid = { error: 'Pièce ou identifiant invalide.' };
const missing = { error: 'Pièce introuvable.' };

export function registerMuseum(
  app: FastifyInstance,
  db: NodePgDatabase,
  catalog: Catalog | undefined,
  requireUser: preHandlerAsyncHookHandler,
  requireOrigin: preHandlerAsyncHookHandler,
  registryRoot?: string,
  canReadSimulation: (
    userId: string,
    projectId: string,
    commit: string,
  ) => boolean = () => true,
) {
  const repository = (request: FastifyRequest) =>
    museumRepository(db, request.sessionUser!.id);
  async function resolveArtifact(
    userId: string,
    artifact: z.infer<typeof museumArtifactSchema> | null,
  ) {
    if (!artifact) return null;
    if (!canReadSimulation(userId, artifact.id, artifact.commit))
      return undefined;
    const project =
      registryRoot && (await findSimulation(registryRoot, artifact.id));
    if (
      !project ||
      project.versions[artifact.commit]?.digest !== artifact.digest
    )
      return undefined;
    return `simulation:${artifact.id}:${artifact.commit}:${artifact.digest}`;
  }
  const unavailable = {
    error: 'Cette version de simulation est indisponible.',
  };
  const write = {
    preHandler: [requireUser, requireOrigin],
    bodyLimit: 112 * 1024,
  };
  app.get('/api/museum', { preHandler: requireUser }, async (request) =>
    repository(request).list(),
  );
  app.get(
    '/api/museum/items/:id',
    { preHandler: requireUser },
    async (request, reply) => {
      const params = identifier.safeParse(request.params);
      if (!params.success) return reply.code(400).send(invalid);
      const item = await repository(request).get(params.data.id, true);
      return item ?? reply.code(404).send(missing);
    },
  );

  app.get(
    '/api/museum/items/:id/versions/:versionId/thumbnail',
    { preHandler: requireUser },
    async (request, reply) => {
      const params = identifier
        .extend({ versionId: z.uuid() })
        .safeParse(request.params);
      if (!params.success) return reply.code(404).send(missing);
      const capture = await repository(request).capture(
        params.data.id,
        params.data.versionId,
      );
      return capture
        ? reply.type('image/png').send(Buffer.from(capture, 'base64'))
        : reply.code(404).send(missing);
    },
  );

  app.post('/api/museum/items', write, async (request, reply) => {
    const body = create.safeParse(request.body);
    if (!body.success) return reply.code(400).send(invalid);
    const { artifact, measurements, capture, ...draft } = body.data;
    const reference = await resolveArtifact(request.sessionUser!.id, artifact);
    if (reference === undefined) return reply.code(422).send(unavailable);
    const experiment = catalog?.experiments.find(
      ({ id }) => id === body.data.experimentId,
    );
    if (!catalog || !experiment)
      return reply.code(422).send({ error: 'Expérience inconnue.' });
    const userId = request.sessionUser!.id;
    const item = await db.transaction(async (tx) => {
      const progress = userRepository(tx, userId);
      const state = computeProgress(
        catalog,
        await progress.listProgress(),
        await progress.listMedals(),
      ).find(({ nodeId }) => nodeId === experiment.id);
      if (state?.status === 'locked') return null;
      return museumRepository(tx, userId).insert(
        draft,
        experiment.workshop?.demo ?? null,
        reference,
        measurements,
        capture,
      );
    });
    if (!item)
      return reply.code(409).send({ error: 'Expérience verrouillée.' });
    return reply
      .code(201)
      .header('Location', `/api/museum/items/${item.id}`)
      .send(item);
  });

  app.patch('/api/museum/items/:id', write, async (request, reply) => {
    const params = identifier.safeParse(request.params);
    const body = edit.safeParse(request.body);
    if (!params.success || !body.success) return reply.code(400).send(invalid);
    const { artifact, measurements, capture, ...patch } = body.data;
    if (capture && !artifact) return reply.code(400).send(invalid);
    const id = params.data.id;
    const userId = request.sessionUser!.id;
    const updated = await db.transaction(async (tx) => {
      const repo = museumRepository(tx, userId);
      if (!(await repo.get(id))) return undefined;
      const reference =
        artifact === undefined
          ? undefined
          : await resolveArtifact(request.sessionUser!.id, artifact);
      if (artifact !== undefined && reference === undefined) return null;
      return (await repo.update(id, patch, reference, measurements, capture))
        ? repo.get(id, true)
        : undefined;
    });
    if (updated === null) return reply.code(422).send(unavailable);
    return updated ?? reply.code(404).send(missing);
  });

  app.delete('/api/museum/items/:id', write, async (request, reply) => {
    const params = identifier.safeParse(request.params);
    if (!params.success) return reply.code(400).send(invalid);
    return (await repository(request).remove(params.data.id))
      ? reply.code(204).send()
      : reply.code(404).send(missing);
  });
}
