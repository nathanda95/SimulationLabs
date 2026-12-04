import type { Catalog } from '@simulation-academy/content-schema';
import { computeProgress } from '@simulation-academy/domain';
import type {
  DashboardActivity,
  DashboardSummary,
} from '@simulation-academy/domain';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { FastifyInstance, preHandlerAsyncHookHandler } from 'fastify';
import { userRepository } from '../db/repository.ts';
import { museumRepository } from '../museum/repository.ts';

export function registerDashboard(
  app: FastifyInstance,
  db: NodePgDatabase,
  catalog: Catalog,
  requireUser: preHandlerAsyncHookHandler,
  unpublished: (id: string) => boolean,
) {
  const worlds = new Map(catalog.worlds.map(({ id, title }) => [id, title]));
  const activities = new Map(
    catalog.experiments.map(
      ({ id, title, summary, worldId }): [string, DashboardActivity] => [
        id,
        { id, title, summary, worldTitle: worlds.get(worldId)! },
      ],
    ),
  );

  app.get('/api/dashboard', { preHandler: requireUser }, async (request) => {
    const userId = request.sessionUser!.id;
    return db.transaction(
      async (tx): Promise<DashboardSummary> => {
        const repo = userRepository(tx, userId);
        const progress = await repo.listProgress();
        const medals = await repo.listMedals();
        const nodes = new Map(
          computeProgress(catalog, progress, medals).map(
            ({ nodeId, status }) => [nodeId, status],
          ),
        );
        const recentPieces = (await museumRepository(tx, userId).list()).slice(
          0,
          3,
        );
        const noteCount = await repo.countNotes();
        const totalXp = await repo.totalXp();
        const resume = progress
          .filter(
            ({ nodeId }) =>
              activities.has(nodeId) &&
              !unpublished(nodeId) &&
              nodes.get(nodeId) === 'in_progress',
          )
          .sort(
            (a, b) =>
              (b.startedAt?.getTime() ?? 0) - (a.startedAt?.getTime() ?? 0) ||
              a.nodeId.localeCompare(b.nodeId),
          )[0];
        const next = catalog.experiments.find(
          ({ id }) => !unpublished(id) && nodes.get(id) === 'available',
        );
        const medal = medals
          .filter(({ experimentId }) => activities.has(experimentId))
          .sort(
            (a, b) =>
              b.awardedAt.getTime() - a.awardedAt.getTime() ||
              a.id.localeCompare(b.id),
          )[0];
        const tally = (entries: readonly { id: string }[]) => ({
          completed: entries.filter(
            ({ id }) =>
              nodes.get(id) === 'completed' || nodes.get(id) === 'mastered',
          ).length,
          total: entries.length,
        });
        return {
          firstVisit:
            progress.length === 0 &&
            medals.length === 0 &&
            recentPieces.length === 0 &&
            noteCount === 0 &&
            totalXp === 0,
          catalogMode: catalog.mode,
          totalXp,
          experiments: tally(catalog.experiments),
          bosses: tally(catalog.bosses),
          medalCount: medals.length,
          noteCount,
          resume: resume ? activities.get(resume.nodeId)! : null,
          resumedMissionStartedAt: resume?.startedAt?.toISOString() ?? null,
          next: next ? activities.get(next.id)! : null,
          victory: medal
            ? {
                ...activities.get(medal.experimentId)!,
                tier: medal.tier,
                awardedAt: medal.awardedAt.toISOString(),
              }
            : null,
          recentPieces,
        };
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    );
  });
}
