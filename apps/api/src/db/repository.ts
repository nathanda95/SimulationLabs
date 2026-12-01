import { and, eq, inArray, sql } from 'drizzle-orm';
import { bronzeXp } from '@simulation-academy/domain';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import {
  medals,
  museumItems,
  museumVersions,
  progress,
  researchNotes,
  rewardEvents,
  users,
} from './schema.ts';

export function userRepository(db: NodePgDatabase, userId: string) {
  return {
    start: (nodeId: string) =>
      db
        .insert(progress)
        .values({
          userId,
          nodeId,
          status: 'in_progress',
          startedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: [progress.userId, progress.nodeId],
          set: {
            status: 'in_progress',
            startedAt: sql`coalesce(${progress.startedAt}, now())`,
          },
          setWhere: inArray(progress.status, ['locked', 'available']),
        }),
    lockOwner: () =>
      db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, userId))
        .for('update'),
    totalXp: async () => {
      const [row] = await db
        .select({
          total: sql`coalesce(sum(${rewardEvents.xpDelta}), 0)`.mapWith(Number),
        })
        .from(rewardEvents)
        .where(eq(rewardEvents.userId, userId));
      return row!.total;
    },
    recordBronze: async (experimentId: string) => {
      const now = new Date();
      const [medal] = await db
        .insert(medals)
        .values({ userId, experimentId, tier: 'bronze' })
        .onConflictDoNothing({
          target: [medals.userId, medals.experimentId, medals.tier],
        })
        .returning({ id: medals.id });
      await db
        .insert(progress)
        .values({
          userId,
          nodeId: experimentId,
          status: 'completed',
          startedAt: now,
          completedAt: now,
        })
        .onConflictDoUpdate({
          target: [progress.userId, progress.nodeId],
          set: {
            status: sql`case when ${progress.status} = 'mastered' then ${progress.status} else 'completed'::progress_status end`,
            startedAt: sql`coalesce(${progress.startedAt}, now())`,
            completedAt: sql`coalesce(${progress.completedAt}, now())`,
          },
        });
      if (!medal) return 0;
      const [event] = await db
        .insert(rewardEvents)
        .values({
          userId,
          rewardKey: `medal:bronze:${experimentId}`,
          xpDelta: bronzeXp,
          sourceId: experimentId,
        })
        .onConflictDoNothing({
          target: [rewardEvents.userId, rewardEvents.rewardKey],
        })
        .returning({ xp: rewardEvents.xpDelta });
      return event?.xp ?? 0;
    },
    listProgress: () =>
      db.select().from(progress).where(eq(progress.userId, userId)),
    listMedals: () => db.select().from(medals).where(eq(medals.userId, userId)),
    listRewardEvents: () =>
      db.select().from(rewardEvents).where(eq(rewardEvents.userId, userId)),
    getNote: async (id: string) => {
      const [note] = await db
        .select()
        .from(researchNotes)
        .where(and(eq(researchNotes.userId, userId), eq(researchNotes.id, id)));
      return note;
    },
    updateNote: async (id: string, bodyMd: string) => {
      const [note] = await db
        .update(researchNotes)
        .set({ bodyMd, updatedAt: new Date() })
        .where(and(eq(researchNotes.userId, userId), eq(researchNotes.id, id)))
        .returning();
      return note;
    },
    getMuseumItem: async (id: string) => {
      const [item] = await db
        .select()
        .from(museumItems)
        .where(and(eq(museumItems.userId, userId), eq(museumItems.id, id)));
      return item;
    },
    listMuseumVersions: (itemId: string) =>
      db
        .select({ version: museumVersions })
        .from(museumVersions)
        .innerJoin(museumItems, eq(museumVersions.itemId, museumItems.id))
        .where(and(eq(museumItems.userId, userId), eq(museumItems.id, itemId))),
  };
}
