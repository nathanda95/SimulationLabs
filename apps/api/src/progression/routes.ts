import { catalogIdSchema } from '@simulation-academy/content-schema';
import type { Catalog } from '@simulation-academy/content-schema';
import { computeProgress } from '@simulation-academy/domain';
import type { WorkshopDetails } from '@simulation-academy/domain';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { FastifyInstance, preHandlerAsyncHookHandler } from 'fastify';
import { z } from 'zod';
import { userRepository } from '../db/repository.ts';

const paramsSchema = z.object({ nodeId: catalogIdSchema });

export function registerProgression(
  app: FastifyInstance,
  db: NodePgDatabase,
  catalog: Catalog,
  requireUser: preHandlerAsyncHookHandler,
  requireOrigin: preHandlerAsyncHookHandler,
) {
  async function readProgress(userId: string) {
    return db.transaction(
      async (tx) => {
        const repository = userRepository(tx, userId);
        return computeProgress(
          catalog,
          await repository.listProgress(),
          await repository.listMedals(),
        );
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    );
  }

  const publicExperiments = catalog.experiments.map(
    ({ workshop, ...experiment }) => {
      void workshop;
      return experiment;
    },
  );
  app.get('/api/campaign', async () => ({
    ...catalog,
    experiments: publicExperiments,
  }));

  app.get(
    '/api/lab/:nodeId',
    { preHandler: requireUser },
    async (request, reply) => {
      const params = paramsSchema.safeParse(request.params);
      if (!params.success)
        return reply.code(400).send({ error: 'Identifiant invalide.' });
      const { nodeId } = params.data;
      const activity = [
        ...catalog.experiments,
        ...catalog.bosses,
        ...catalog.quests,
      ].find(({ id }) => id === nodeId);
      if (!activity)
        return reply.code(404).send({ error: 'Activité inconnue.' });
      const node = (await readProgress(request.sessionUser!.id)).find(
        (candidate) => candidate.nodeId === nodeId,
      )!;
      if (node.status === 'locked')
        return reply.code(409).send({ error: 'Prérequis incomplets.' });
      const details: WorkshopDetails = {
        status: node.status,
        objectives:
          'tiers' in activity ? activity.tiers.bronze : activity.objectives,
        content: 'workshop' in activity ? activity.workshop : undefined,
      };
      return details;
    },
  );

  app.get('/api/progress', { preHandler: requireUser }, async (request) => ({
    catalogVersion: catalog.version,
    catalogMode: catalog.mode,
    nodes: await readProgress(request.sessionUser!.id),
  }));

  app.post(
    '/api/progress/:nodeId/start',
    {
      preHandler: [requireUser, requireOrigin],
      bodyLimit: 1024,
    },
    async (request, reply) => {
      const params = paramsSchema.safeParse(request.params);
      if (!params.success)
        return reply.code(400).send({ error: 'Identifiant invalide.' });
      const { nodeId } = params.data;
      const userId = request.sessionUser!.id;
      const node = (await readProgress(userId)).find(
        (candidate) => candidate.nodeId === nodeId,
      );
      if (!node) return reply.code(404).send({ error: 'Nœud inconnu.' });
      if (node.status === 'locked')
        return reply.code(409).send({ error: 'Prérequis incomplets.' });
      if (node.status !== 'available') return node;
      await userRepository(db, userId).start(nodeId);
      return (await readProgress(userId)).find(
        (candidate) => candidate.nodeId === nodeId,
      )!;
    },
  );
}
