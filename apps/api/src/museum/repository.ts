import { and, desc, eq, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { MuseumDraft, MuseumPiece } from '@simulation-academy/domain';
import { museumItems, museumVersions } from '../db/schema.ts';

export function museumRepository(db: NodePgDatabase, userId: string) {
  const owns = and(
    eq(museumItems.userId, userId),
    eq(museumItems.visibility, 'private'),
  );
  const entry = db
    .select({
      previewAsset: museumVersions.previewAsset,
    })
    .from(museumVersions)
    .where(eq(museumVersions.itemId, museumItems.id))
    .orderBy(museumVersions.id)
    .limit(1)
    .as('entry');
  const select = () =>
    db
      .select({
        id: museumItems.id,
        title: museumItems.title,
        description: museumItems.description,
        createdAt: museumItems.createdAt,
        experimentId: museumItems.experimentId,
        previewAsset: entry.previewAsset,
      })
      .from(museumItems)
      .leftJoinLateral(entry, sql`true`);

  function serialize({
    id,
    title,
    description,
    experimentId,
    createdAt,
    previewAsset,
  }: Awaited<ReturnType<typeof select>>[number]): MuseumPiece {
    return {
      id,
      title,
      description,
      experimentId,
      createdAt: createdAt.toISOString(),
      visibility: 'private',
      thumbnail: previewAsset === 'orbit-preview' ? previewAsset : null,
    };
  }

  return {
    list: async () =>
      (
        await select()
          .where(owns)
          .orderBy(desc(museumItems.createdAt), desc(museumItems.id))
      ).map(serialize),
    get: async (id: string) => {
      const [row] = await select().where(and(owns, eq(museumItems.id, id)));
      return row && serialize(row);
    },
    insert: async (draft: MuseumDraft, thumbnail: MuseumPiece['thumbnail']) => {
      const [item] = await db
        .insert(museumItems)
        .values({ ...draft, userId })
        .returning();
      if (thumbnail)
        await db.insert(museumVersions).values({
          itemId: item!.id,
          previewAsset: thumbnail,
          metadataJson: {},
        });
      return serialize({ ...item!, previewAsset: thumbnail });
    },
    update: async (
      id: string,
      patch: Partial<Pick<MuseumDraft, 'title' | 'description'>>,
    ) => {
      const [updated] = await db
        .update(museumItems)
        .set(patch)
        .where(and(owns, eq(museumItems.id, id)))
        .returning({ id: museumItems.id });
      return Boolean(updated);
    },
    remove: async (id: string) => {
      const [deleted] = await db
        .delete(museumItems)
        .where(and(owns, eq(museumItems.id, id)))
        .returning({ id: museumItems.id });
      return Boolean(deleted);
    },
  };
}
