import { and, eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { FastifyInstance, preHandlerAsyncHookHandler } from 'fastify';
import { catalogIdSchema } from '@simulation-academy/content-schema';
import type { Catalog } from '@simulation-academy/content-schema';
import { z } from 'zod';
import { commitProofs, githubConnections, users } from '../db/schema.ts';
import { githubRepository } from './routes.ts';

const paramsSchema = z.object({ nodeId: catalogIdSchema });
const urlPrefix = `https://github.com/${githubRepository}/commit/`;
const shaSchema = z.string().regex(/^[a-fA-F0-9]{40}$/);
const proofSchema = z.strictObject({
  commit: z.string().min(1).max(160),
  projectPath: z.string().max(512).nullable(),
});

export function parseCommit(input: string) {
  const sha = shaSchema.safeParse(
    input.startsWith(urlPrefix) ? input.slice(urlPrefix.length) : input,
  );
  return sha.success ? sha.data.toLowerCase() : undefined;
}

export function registerCommitProofs(
  app: FastifyInstance,
  db: NodePgDatabase,
  catalog: Catalog,
  requireUser: preHandlerAsyncHookHandler,
  requireOrigin: preHandlerAsyncHookHandler,
  fetchGitHub = fetch,
) {
  const nodes = new Map(
    [...catalog.experiments, ...catalog.bosses].map((node) => [node.id, node]),
  );
  const security = [requireUser, requireOrigin];
  app.get(
    '/api/github/proofs/:nodeId',
    { preHandler: requireUser },
    async (request, reply) => {
      const params = paramsSchema.safeParse(request.params);
      const node = params.success ? nodes.get(params.data.nodeId) : undefined;
      if (!node) return reply.code(404).send({ error: 'Activité inconnue.' });
      const owner = request.sessionUser!.id;
      const [existing] = await db
        .select({
          sha: commitProofs.sha,
          projectPath: commitProofs.projectPath,
        })
        .from(commitProofs)
        .where(
          and(eq(commitProofs.userId, owner), eq(commitProofs.nodeId, node.id)),
        );
      const [connection] = await db
        .select({ id: githubConnections.userId })
        .from(githubConnections)
        .where(eq(githubConnections.userId, owner));
      return {
        proof: existing ? { ...existing, url: urlPrefix + existing.sha } : null,
        linked: Boolean(connection),
        projectPath: `experiences/${node.worldId}/${node.id}`,
      };
    },
  );

  app.put(
    '/api/github/proofs/:nodeId',
    { preHandler: security, bodyLimit: 2048 },
    async (request, reply) => {
      const params = paramsSchema.safeParse(request.params);
      const node = params.success ? nodes.get(params.data.nodeId) : undefined;
      const input = proofSchema.safeParse(request.body);
      if (!node) return reply.code(404).send({ error: 'Activité inconnue.' });
      if (!input.success)
        return reply.code(400).send({ error: 'Preuve invalide.' });
      const { projectPath } = input.data;
      const sha = parseCommit(input.data.commit);
      if (
        !sha ||
        (projectPath !== null &&
          projectPath !== `experiences/${node.worldId}/${node.id}`)
      )
        return reply.code(400).send({ error: 'SHA, URL ou chemin invalide.' });
      const owner = request.sessionUser!.id;
      const [connection] = await db
        .select({ id: githubConnections.userId })
        .from(githubConnections)
        .where(eq(githubConnections.userId, owner));
      if (!connection)
        return reply.code(403).send({ error: 'Connexion GitHub requise.' });
      try {
        const response = await fetchGitHub(
          `https://api.github.com/repos/${githubRepository}/commits/${sha}`,
          {
            headers: {
              Accept: 'application/vnd.github.sha',
              'X-GitHub-Api-Version': '2022-11-28',
            },
            redirect: 'error',
            signal: AbortSignal.timeout(6000),
          },
        );
        if (response.status === 404)
          return reply
            .code(422)
            .send({ error: 'Commit introuvable dans le dépôt officiel.' });
        if (!response.ok || (await response.text()).trim() !== sha)
          throw new Error();
      } catch {
        return reply.code(502).send({
          error:
            'GitHub est indisponible. La preuve enregistrée est conservée.',
        });
      }

      const saved = await db.transaction(async (tx) => {
        await tx
          .select({ id: users.id })
          .from(users)
          .where(eq(users.id, owner))
          .for('update');
        const [current] = await tx
          .select({ id: githubConnections.userId })
          .from(githubConnections)
          .where(eq(githubConnections.userId, owner));
        if (!current) return false;
        await tx
          .insert(commitProofs)
          .values({ userId: owner, nodeId: node.id, sha, projectPath })
          .onConflictDoUpdate({
            target: [commitProofs.userId, commitProofs.nodeId],
            set: { sha, projectPath },
          });
        return true;
      });
      if (!saved)
        return reply.code(403).send({ error: 'Connexion GitHub requise.' });
      return { sha, projectPath, url: urlPrefix + sha };
    },
  );

  app.delete(
    '/api/github/proofs/:nodeId',
    { preHandler: security },
    async (request, reply) => {
      const params = paramsSchema.safeParse(request.params);
      if (!params.success || !nodes.has(params.data.nodeId))
        return reply.code(404).send({ error: 'Activité inconnue.' });
      await db
        .delete(commitProofs)
        .where(
          and(
            eq(commitProofs.userId, request.sessionUser!.id),
            eq(commitProofs.nodeId, params.data.nodeId),
          ),
        );
      return reply.code(204).send();
    },
  );
}
