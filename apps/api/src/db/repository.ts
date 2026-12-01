import { and, eq, inArray, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import {
  medals,
  museumItems,
  museumVersions,
  progress,
  researchNotes,
  rewardEvents,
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
