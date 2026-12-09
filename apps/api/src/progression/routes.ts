import { readFile } from 'node:fs/promises';
import type { EditorialContent } from '../content/editorial.ts';
import { registerTrophies } from './trophies.ts';
import { registerDashboard } from '../dashboard/routes.ts';
import {
  catalogIdSchema,
  medalTierSchema,
} from '@simulation-academy/content-schema';
import type { Catalog } from '@simulation-academy/content-schema';
import {
  computeProgress,
  medalOrder,
  medalXp,
  projectTrophyEntries,
} from '@simulation-academy/domain';
import type {
  BronzeClaim,
  NodeProgress,
  WorkshopDetails,
} from '@simulation-academy/domain';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { FastifyInstance, preHandlerAsyncHookHandler } from 'fastify';
import { z } from 'zod';
import { userRepository } from '../db/repository.ts';

const paramsSchema = z.object({ nodeId: catalogIdSchema });
const medalParams = paramsSchema.extend({ tier: medalTierSchema });
const checklistSchema = z.strictObject({
  catalogVersion: z.string(),
  checkedCriteria: z.array(z.number().int().nonnegative()),
});

export function registerProgression(
  app: FastifyInstance,
  db: NodePgDatabase,
  catalog: Catalog,
  requireUser: preHandlerAsyncHookHandler,
  requireOrigin: preHandlerAsyncHookHandler,
  editorial?: EditorialContent,
) {
  async function presentReward(
    repository: ReturnType<typeof userRepository>,
    rewardKey: string,
    fresh: boolean,
    worldsBefore?: NodeProgress[],
  ): Promise<NonNullable<BronzeClaim['presentation']>> {
    if (!fresh) return { fresh: false, milestones: [] };
    const events = await repository.listRewardEvents();
    const earlier = events.filter((event) => event.rewardKey !== rewardKey);
    const milestones: NonNullable<BronzeClaim['presentation']>['milestones'] =
      [];
    for (const [kind, definitions] of [
      ['success', catalog.achievements ?? []],
      ['skill', catalog.skills ?? []],
    ] as const) {
      const known = new Set(
        projectTrophyEntries(definitions, earlier)
          .filter(({ awardedAt }) => awardedAt)
          .map(({ id }) => id),
      );
      for (const { id, title, awardedAt } of projectTrophyEntries(
        definitions,
        events,
      )) {
        if (awardedAt && !known.has(id)) milestones.push({ id, title, kind });
      }
    }
    if (worldsBefore) {
      const locked = new Set(
        worldsBefore
          .filter(({ status }) => status === 'locked')
          .map(({ nodeId }) => nodeId),
      );
      const after = new Map(
        computeProgress(
          catalog,
          await repository.listProgress(),
          await repository.listMedals(),
        ).map(({ nodeId, status }) => [nodeId, status]),
      );
      for (const { id, title } of catalog.worlds) {
        const status = after.get(id);
        if (locked.has(id) && status && status !== 'locked')
          milestones.push({ id, title, kind: 'unlock' });
      }
    }
    return { fresh: true, milestones };
  }

  const unpublished = (id: string) => {
    const status = editorial?.get(id)?.status;
    return status !== undefined && status !== 'published';
  };

  app.get(
    '/api/lab/:nodeId/illustrations/:assetId',
    { preHandler: requireUser },
    async (request, reply) => {
      const params = paramsSchema
        .extend({ assetId: catalogIdSchema })
        .safeParse(request.params);
      if (!params.success || unpublished(params.data.nodeId))
        return reply.code(404).send();
      const entry = editorial?.get(params.data.nodeId);
      const asset = entry?.assets.get(params.data.assetId);
      if (
        !asset ||
        (await readProgress(request.sessionUser!.id)).find(
          ({ nodeId }) => nodeId === params.data.nodeId,
        )?.status === 'locked'
      )
        return reply.code(404).send();
      return reply
        .type(asset.mime)
        .header('X-Content-Type-Options', 'nosniff')
        .header('Cache-Control', 'private, no-store')
        .send(await readFile(asset.file));
    },
  );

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
    publication: Object.fromEntries(
      Array.from(editorial ?? [], ([id, entry]) => [id, entry.status]),
    ),
  }));

  app.get(
    '/api/lab/:nodeId',
    { preHandler: requireUser },
    async (request, reply) => {
      reply.header('Cache-Control', 'private, no-store');
      const params = paramsSchema.safeParse(request.params);
      if (!params.success)
        return reply.code(400).send({ error: 'Identifiant invalide.' });
      const { nodeId } = params.data;
      if (unpublished(nodeId))
        return reply.code(409).send({ error: 'Cours indisponible.' });
      const activity = [
        ...catalog.experiments,
        ...catalog.bosses,
        ...catalog.quests,
      ].find(({ id }) => id === nodeId);
      if (!activity)
        return reply.code(404).send({ error: 'Activité inconnue.' });
      return db.transaction(
        async (tx) => {
          const repository = userRepository(tx, request.sessionUser!.id);
          const medals = await repository.listMedals();
          const node = computeProgress(
            catalog,
            await repository.listProgress(),
            medals,
          ).find((candidate) => candidate.nodeId === nodeId)!;
          if (node.status === 'locked')
            return reply.code(409).send({ error: 'Prérequis incomplets.' });
          const details: WorkshopDetails = {
            status: node.status,
            lesson: editorial?.get(nodeId)?.lesson,
            objectives:
              'tiers' in activity ? activity.tiers.bronze : activity.objectives,
            content: 'workshop' in activity ? activity.workshop : undefined,
          };
          if ('tiers' in activity) {
            details.medals = medalOrder.flatMap((tier) => {
              const criteria = activity.tiers[tier];
              return criteria
                ? [
                    {
                      tier,
                      criteria,
                      earned: medals.some(
                        (medal) =>
                          medal.experimentId === nodeId && medal.tier === tier,
                      ),
                    },
                  ]
                : [];
            });
            details.bronze = {
              earned: medals.some(
                (medal) =>
                  medal.experimentId === nodeId && medal.tier === 'bronze',
              ),
              totalXp: await repository.totalXp(),
              catalogVersion: catalog.version,
            };
          }
          if (catalog.bosses.some(({ id }) => id === nodeId)) {
            details.boss = { catalogVersion: catalog.version };
          }
          if (catalog.quests.some(({ id }) => id === nodeId)) {
            details.quest = { catalogVersion: catalog.version };
          }
          return details;
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      );
    },
  );

  app.post(
    '/api/experiments/:nodeId/medals/:tier/claim',
    {
      preHandler: [requireUser, requireOrigin],
      bodyLimit: 4096,
    },
    async (request, reply) => {
      const params = medalParams.safeParse(request.params);
      const checklist = checklistSchema.safeParse(request.body);
      if (!params.success || !checklist.success)
        return reply
          .code(400)
          .send({ error: 'Demande de validation invalide.' });
      const experiment = catalog.experiments.find(
        ({ id }) => id === params.data.nodeId,
      );
      if (!experiment)
        return reply.code(404).send({ error: 'Expérience inconnue.' });
      if (checklist.data.catalogVersion !== catalog.version)
        return reply
          .code(409)
          .send({ error: 'Le catalogue a changé. Recharge l’atelier.' });
      if (unpublished(experiment.id))
        return reply.code(409).send({ error: 'Cours indisponible.' });
      const { tier } = params.data;
      const criteria = experiment.tiers[tier];
      if (!criteria)
        return reply.code(404).send({ error: 'Palier indisponible.' });
      const checked = new Set(checklist.data.checkedCriteria);
      if (
        checklist.data.checkedCriteria.length !== criteria.length ||
        !criteria.every((_, index) => checked.has(index))
      ) {
        return reply.code(422).send({
          error: 'Tous les critères du palier doivent être confirmés.',
        });
      }

      const result = await db.transaction(
        async (tx) => {
          const repository = userRepository(tx, request.sessionUser!.id);
          // Serializes claims for this account, including claims on different experiments.
          await repository.lockOwner();
          const medals = await repository.listMedals();
          const node = computeProgress(
            catalog,
            await repository.listProgress(),
            medals,
          ).find(({ nodeId }) => nodeId === experiment.id)!;
          const ownsTier = (required: typeof tier) =>
            medals.some(
              (medal) =>
                medal.experimentId === experiment.id && medal.tier === required,
            );
          const prerequisites = medalOrder
            .slice(0, medalOrder.indexOf(tier))
            .filter((required) => experiment.tiers[required]);
          if (
            node.status === 'locked' ||
            (!ownsTier(tier) && !prerequisites.every(ownsTier))
          )
            return null;
          const xpGained = await repository.recordMedal(
            experiment.id,
            tier,
            experiment.medalXp?.[tier] ?? medalXp[tier],
          );
          const claim: BronzeClaim = {
            status:
              tier === 'gold' || node.status === 'mastered'
                ? 'mastered'
                : 'completed',
            xpGained,
            totalXp: await repository.totalXp(),
            presentation: await presentReward(
              repository,
              `medal:${tier}:${experiment.id}`,
              !ownsTier(tier),
            ),
          };
          return claim;
        },
        { isolationLevel: 'read committed' },
      );
      if (!result)
        return reply.code(409).send({ error: 'Prérequis incomplets.' });
      return result;
    },
  );

  for (const kind of ['boss', 'quest'] as const) {
    const activities = kind === 'boss' ? catalog.bosses : catalog.quests;
    const collection = kind === 'boss' ? 'bosses' : 'quests';
    app.post(
      `/api/${collection}/:nodeId/complete`,
      { preHandler: [requireUser, requireOrigin], bodyLimit: 4096 },
      async (request, reply) => {
        const params = paramsSchema.safeParse(request.params);
        const checklist = checklistSchema.safeParse(request.body);
        if (!params.success || !checklist.success)
          return reply
            .code(400)
            .send({ error: 'Demande de validation invalide.' });
        const activity = activities.find(({ id }) => id === params.data.nodeId);
        if (!activity)
          return reply.code(404).send({ error: 'Activité inconnue.' });
        if (checklist.data.catalogVersion !== catalog.version)
          return reply
            .code(409)
            .send({ error: 'Le catalogue a changé. Recharge l’atelier.' });
        const checked = new Set(checklist.data.checkedCriteria);
        if (
          checklist.data.checkedCriteria.length !==
            activity.objectives.length ||
          !activity.objectives.every((_, index) => checked.has(index))
        ) {
          return reply.code(422).send({
            error: 'Tous les critères de l’activité doivent être confirmés.',
          });
        }
        const result = await db.transaction(
          async (tx) => {
            const repository = userRepository(tx, request.sessionUser!.id);
            await repository.lockOwner();
            const before = computeProgress(
              catalog,
              await repository.listProgress(),
              await repository.listMedals(),
            );
            const node = before.find(({ nodeId }) => nodeId === activity.id)!;
            if (node.status === 'locked') return null;
            const reward =
              kind === 'boss'
                ? 250
                : 'xp' in activity && typeof activity.xp === 'number'
                  ? activity.xp
                  : 40;
            const xp =
              kind === 'quest' && catalog.questXpCap !== undefined
                ? Math.min(
                    reward,
                    Math.max(
                      0,
                      catalog.questXpCap - (await repository.totalQuestXp()),
                    ),
                  )
                : reward;
            const xpGained = await repository.recordActivityCompletion(
              activity.id,
              kind,
              xp,
            );
            return {
              status: 'completed',
              xpGained,
              totalXp: await repository.totalXp(),
              presentation: await presentReward(
                repository,
                `${kind}:${activity.id}`,
                node.status !== 'completed' && node.status !== 'mastered',
                kind === 'boss' ? before : undefined,
              ),
            };
          },
          { isolationLevel: 'read committed' },
        );
        if (!result)
          return reply.code(409).send({ error: 'Prérequis incomplets.' });
        return result;
      },
    );
  }

  registerDashboard(app, db, catalog, requireUser, unpublished);
  registerTrophies(app, db, catalog, requireUser);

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
      if (unpublished(nodeId))
        return reply.code(409).send({ error: 'Cours indisponible.' });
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
