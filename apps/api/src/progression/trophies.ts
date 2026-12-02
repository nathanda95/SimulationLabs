import type { Catalog } from '@simulation-academy/content-schema';
import {
  computeProgress,
  medalOrder,
  projectTrophyEntries,
} from '@simulation-academy/domain';
import type { TrophyCollection } from '@simulation-academy/domain';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { FastifyInstance, preHandlerAsyncHookHandler } from 'fastify';
import { userRepository } from '../db/repository.ts';

const tierLabels = { bronze: 'Bronze', silver: 'Argent', gold: 'Or' };

export function registerTrophies(
  app: FastifyInstance,
  db: NodePgDatabase,
  catalog: Catalog,
  requireUser: preHandlerAsyncHookHandler,
) {
  app.get(
    '/api/trophies',
    { preHandler: requireUser },
    async (request, reply) => {
      reply.header('Cache-Control', 'private, no-store');
      return db.transaction(
        async (tx): Promise<TrophyCollection> => {
          const repository = userRepository(tx, request.sessionUser!.id);
          const medals = await repository.listMedals();
          const events = await repository.listRewardEvents();
          const statuses = new Map(
            computeProgress(
              catalog,
              await repository.listProgress(),
              medals,
            ).map(({ nodeId, status }) => [nodeId, status]),
          );
          const awarded = new Map(
            medals.map(({ experimentId, tier, awardedAt }) => [
              `${experimentId}:${tier}`,
              awardedAt.toISOString(),
            ]),
          );
          const labels = new Map(
            [...catalog.worlds, ...catalog.experiments, ...catalog.bosses].map(
              ({ id, title }) => [id, title],
            ),
          );
          return {
            fixture: catalog.mode === 'fixture',
            achievements: projectTrophyEntries(
              catalog.achievements ?? [],
              events,
            ),
            skills: projectTrophyEntries(catalog.skills ?? [], events),
            worlds: catalog.worlds.map((world) => ({
              id: world.id,
              title: world.title,
              experiments: catalog.experiments
                .filter(({ worldId }) => worldId === world.id)
                .map((experiment) => ({
                  id: experiment.id,
                  title: experiment.title,
                  medals: medalOrder.flatMap((tier, index) => {
                    const criteria = experiment.tiers[tier];
                    if (!criteria) return [];
                    const requirements: string[] = [];
                    if (statuses.get(world.id) === 'locked')
                      requirements.push(
                        `Débloquer le monde « ${world.title} ».`,
                      );
                    for (const id of experiment.prerequisites) {
                      if (
                        statuses.get(id) !== 'completed' &&
                        statuses.get(id) !== 'mastered'
                      )
                        requirements.push(
                          `Terminer « ${labels.get(id) ?? id} ».`,
                        );
                    }
                    for (const previous of medalOrder.slice(0, index)) {
                      if (
                        experiment.tiers[previous] &&
                        !awarded.has(`${experiment.id}:${previous}`)
                      )
                        requirements.push(
                          `Obtenir la médaille ${tierLabels[previous]}.`,
                        );
                    }
                    return [
                      {
                        tier,
                        criteria,
                        requirements,
                        awardedAt:
                          awarded.get(`${experiment.id}:${tier}`) ?? null,
                      },
                    ];
                  }),
                })),
            })),
          };
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      );
    },
  );
}
