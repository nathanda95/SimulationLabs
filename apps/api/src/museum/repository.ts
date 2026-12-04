import { and, desc, eq, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type {
  MuseumDraft,
  MuseumMeasurement,
  MuseumPiece,
  MuseumVersion,
} from '@simulation-academy/domain';
import { museumItems, museumVersions } from '../db/schema.ts';
import { readMeasurements } from './measurements.ts';
import { parseMuseumArtifact } from './artifact.ts';

type Fields = Pick<MuseumPiece, 'title' | 'description' | 'tags'>;

export function museumRepository(db: NodePgDatabase, userId: string) {
  const owns = and(
    eq(museumItems.userId, userId),
    eq(museumItems.visibility, 'private'),
  );
  const entry = db
    .select({ previewAsset: museumVersions.previewAsset })
    .from(museumVersions)
    .where(eq(museumVersions.itemId, museumItems.id))
    .orderBy(desc(museumVersions.sequence))
    .limit(1)
    .as('entry');
  const select = () =>
    db
      .select({
        id: museumItems.id,
        title: museumItems.title,
        description: museumItems.description,
        tags: museumItems.tags,
        createdAt: museumItems.createdAt,
        experimentId: museumItems.experimentId,
        previewAsset: entry.previewAsset,
      })
      .from(museumItems)
      .leftJoinLateral(entry, sql`true`);

  const thumbnail = (preview: string | null): MuseumPiece['thumbnail'] =>
    preview === 'orbit-preview' ? preview : null;

  function serialize({
    id,
    title,
    description,
    tags,
    experimentId,
    createdAt,
    previewAsset,
  }: Awaited<ReturnType<typeof select>>[number]): MuseumPiece {
    return {
      id,
      title,
      description,
      tags,
      experimentId,
      createdAt: createdAt.toISOString(),
      visibility: 'private',
      thumbnail: thumbnail(previewAsset),
    };
  }

  const versions = (id: string) =>
    db
      .select()
      .from(museumVersions)
      .where(eq(museumVersions.itemId, id))
      .orderBy(desc(museumVersions.sequence));

  function append(
    itemId: string,
    { title, description, tags }: Fields,
    previewAsset: string | null,
    artifactRef: string | null,
    sequence: number,
    measurements: MuseumMeasurement[],
  ) {
    return db.insert(museumVersions).values({
      itemId,
      sequence,
      previewAsset,
      artifactRef,
      metadataJson: { title, description, tags, measurements },
    });
  }

  return {
    list: async () =>
      (
        await select()
          .where(owns)
          .orderBy(desc(museumItems.createdAt), desc(museumItems.id))
      ).map(serialize),
    get: async (id: string, history = false) => {
      const [row] = await select().where(and(owns, eq(museumItems.id, id)));
      if (!row) return undefined;
      const item = serialize(row);
      if (!history) return item;
      const values = await versions(id);
      const snapshots: MuseumVersion[] = values.map((value) => ({
        id: value.id,
        sequence: value.sequence,
        createdAt: value.createdAt.toISOString(),
        title: String(value.metadataJson.title ?? item.title),
        description: String(value.metadataJson.description ?? item.description),
        tags: Array.isArray(value.metadataJson.tags)
          ? value.metadataJson.tags
          : [],
        thumbnail: thumbnail(value.previewAsset),
        artifact: parseMuseumArtifact(value.artifactRef),
        measurements: readMeasurements(value.metadataJson),
      }));
      return { ...item, versions: snapshots };
    },
    insert: async (
      draft: MuseumDraft & { tags: string[] },
      previewAsset: MuseumPiece['thumbnail'],
      artifactRef: string | null,
      measurements: MuseumMeasurement[],
    ) => {
      const [item] = await db
        .insert(museumItems)
        .values({ ...draft, userId })
        .returning();
      await append(item!.id, draft, previewAsset, artifactRef, 1, measurements);
      return serialize({ ...item!, previewAsset });
    },
    update: async (
      id: string,
      patch: Partial<Fields>,
      artifactRef: string | null | undefined,
      measurements?: MuseumMeasurement[],
    ) => {
      const [item] = await db
        .select()
        .from(museumItems)
        .where(and(owns, eq(museumItems.id, id)))
        .for('update');
      if (!item) return false;
      const [previous] = await versions(id).limit(1);
      const next = { ...item, ...patch };
      await db
        .update(museumItems)
        .set({
          title: next.title,
          description: next.description,
          tags: next.tags,
        })
        .where(eq(museumItems.id, id));
      await append(
        id,
        next,
        previous?.previewAsset ?? null,
        artifactRef === undefined
          ? (previous?.artifactRef ?? null)
          : artifactRef,
        (previous?.sequence ?? 0) + 1,
        measurements ?? readMeasurements(previous?.metadataJson ?? {}),
      );
      return true;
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
