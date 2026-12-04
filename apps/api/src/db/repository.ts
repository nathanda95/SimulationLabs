import type { NoteDraft } from '@simulation-academy/domain';
import { and, count, desc, eq, inArray, sql } from 'drizzle-orm';
import type { MedalTier } from '@simulation-academy/content-schema';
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
  const ownNote = (id: string) =>
    and(eq(researchNotes.userId, userId), eq(researchNotes.id, id));
  return {
    resetAdvancement: async () => {
      await db.delete(rewardEvents).where(eq(rewardEvents.userId, userId));
      await db.delete(medals).where(eq(medals.userId, userId));
      await db.delete(progress).where(eq(progress.userId, userId));
    },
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
    recordMedal: async (experimentId: string, tier: MedalTier, xp: number) => {
      const status = tier === 'gold' ? 'mastered' : 'completed';
      const now = new Date();
      const [medal] = await db
        .insert(medals)
        .values({ userId, experimentId, tier })
        .onConflictDoNothing({
          target: [medals.userId, medals.experimentId, medals.tier],
        })
        .returning({ id: medals.id });
      await db
        .insert(progress)
        .values({
          userId,
          nodeId: experimentId,
          status,
          startedAt: now,
          completedAt: now,
        })
        .onConflictDoUpdate({
          target: [progress.userId, progress.nodeId],
          set: {
            status: sql`case when ${progress.status} = 'mastered' then ${progress.status} else ${status}::progress_status end`,
            startedAt: sql`coalesce(${progress.startedAt}, now())`,
            completedAt: sql`coalesce(${progress.completedAt}, now())`,
          },
        });
      if (!medal) return 0;
      const [event] = await db
        .insert(rewardEvents)
        .values({
          userId,
          rewardKey: `medal:${tier}:${experimentId}`,
          xpDelta: xp,
          sourceId: experimentId,
        })
        .onConflictDoNothing({
          target: [rewardEvents.userId, rewardEvents.rewardKey],
        })
        .returning({ xp: rewardEvents.xpDelta });
      return event?.xp ?? 0;
    },
    totalQuestXp: async () => {
      const [row] = await db
        .select({
          total: sql`coalesce(sum(${rewardEvents.xpDelta}), 0)`.mapWith(Number),
        })
        .from(rewardEvents)
        .where(
          and(
            eq(rewardEvents.userId, userId),
            sql`${rewardEvents.rewardKey} like 'quest:%'`,
          ),
        );
      return row!.total;
    },
    recordActivityCompletion: async (
      nodeId: string,
      kind: 'boss' | 'quest',
      xp: number,
    ) => {
      const now = new Date();
      await db
        .insert(progress)
        .values({
          userId,
          nodeId,
          status: 'completed',
          startedAt: now,
          completedAt: now,
        })
        .onConflictDoUpdate({
          target: [progress.userId, progress.nodeId],
          set: {
            status: 'completed',
            startedAt: sql`coalesce(${progress.startedAt}, now())`,
            completedAt: sql`coalesce(${progress.completedAt}, now())`,
          },
        });
      const [event] = await db
        .insert(rewardEvents)
        .values({
          userId,
          sourceId: nodeId,
          rewardKey: `${kind}:${nodeId}`,
          xpDelta: xp,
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
    countNotes: async () => {
      const [row] = await db
        .select({ value: count() })
        .from(researchNotes)
        .where(eq(researchNotes.userId, userId));
      return row!.value;
    },
    listNotes: (experimentId?: string) =>
      db
        .select()
        .from(researchNotes)
        .where(
          and(
            eq(researchNotes.userId, userId),
            experimentId === undefined
              ? undefined
              : eq(researchNotes.experimentId, experimentId),
          ),
        )
        .orderBy(desc(researchNotes.updatedAt), desc(researchNotes.id)),
    createNote: async (draft: NoteDraft) => {
      const [note] = await db
        .insert(researchNotes)
        .values({ ...draft, userId })
        .returning();
      return note!;
    },
    getNote: async (id: string) => {
      const [note] = await db.select().from(researchNotes).where(ownNote(id));
      return note;
    },
    updateNote: async (id: string, changes: string | Partial<NoteDraft>) => {
      const patch = typeof changes === 'string' ? { bodyMd: changes } : changes;
      const [note] = await db
        .update(researchNotes)
        .set({ ...patch, updatedAt: new Date() })
        .where(ownNote(id))
        .returning();
      return note;
    },
    deleteNote: async (id: string) => {
      const [deleted] = await db
        .delete(researchNotes)
        .where(ownNote(id))
        .returning({ id: researchNotes.id });
      return Boolean(deleted);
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
