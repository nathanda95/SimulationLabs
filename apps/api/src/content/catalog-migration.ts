import { catalogIdSchema } from '@simulation-academy/content-schema';
import type { Catalog } from '@simulation-academy/content-schema';
import type { Client } from 'pg';
import { z } from 'zod';

const catalogLists = [
  'worlds',
  'experiments',
  'bosses',
  'quests',
  'achievements',
  'skills',
] as const;
type Kind = (typeof catalogLists)[number];

const references = [
  ['progress', 'node_id'],
  ['medals', 'experiment_id'],
  ['research_notes', 'experiment_id'],
  ['museum_items', 'experiment_id'],
  ['commit_proofs', 'node_id'],
  ['reward_events', 'source_id'],
] as const;

export const mappingSchema = z
  .array(
    z.strictObject({
      from: catalogIdSchema,
      to: catalogIdSchema,
    }),
  )
  .max(100);

function identifiers(catalog: Catalog) {
  const values = new Map<string, Kind>();
  for (const kind of catalogLists) {
    for (const { id } of catalog[kind] ?? []) values.set(id, kind);
  }
  return values;
}

async function counts(db: Client, id: string) {
  const fields = references.map(
    ([table, column]) =>
      `(SELECT count(*)::int FROM ${table} WHERE ${column} = $1) AS ${table}`,
  );
  const result = await db.query<Record<(typeof references)[number][0], number>>(
    `SELECT ${fields.join(', ')}`,
    [id],
  );
  return result.rows[0]!;
}

function hasReferences(values: Awaited<ReturnType<typeof counts>>) {
  return Object.values(values).some(Boolean);
}

function prefixes(kind: Kind) {
  if (kind === 'experiments')
    return ['medal:bronze:', 'medal:silver:', 'medal:gold:'];
  if (kind === 'bosses') return ['boss:'];
  if (kind === 'quests') return ['quest:'];
  return [];
}

export async function planCatalogMigration(
  db: Client,
  active: Catalog,
  candidate: Catalog,
  mapping: z.infer<typeof mappingSchema>,
  apply: boolean,
) {
  const before = identifiers(active);
  const after = identifiers(candidate);
  const sources = new Map(mapping.map(({ from, to }) => [from, to]));
  if (
    sources.size !== mapping.length ||
    new Set(sources.values()).size !== mapping.length
  )
    throw new Error('Un renommage doit être une correspondance univoque.');
  for (const [from, to] of sources) {
    const kind = before.get(from);
    if (!kind || after.has(from) || before.has(to) || after.get(to) !== kind)
      throw new Error(
        `Renommage incompatible avec les catalogues : ${from} → ${to}.`,
      );
  }
  for (const [id, kind] of before) {
    if (after.has(id) && after.get(id) !== kind)
      throw new Error(`Type modifié pour l’identifiant ${id}.`);
  }

  await db.query(
    apply ? 'BEGIN' : 'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY',
  );
  try {
    if (apply) {
      await db.query("SET LOCAL lock_timeout = '5s'");
      await db.query(
        `LOCK TABLE ${references.map(([table]) => table).join(', ')} IN SHARE ROW EXCLUSIVE MODE`,
      );
    }
    const removed = await Promise.all(
      [...before]
        .filter(([id]) => !after.has(id))
        .map(async ([id, kind]) => {
          const to = sources.get(id);
          const affected = await counts(db, id);
          const collision = to ? hasReferences(await counts(db, to)) : false;
          const expected = prefixes(kind).map((prefix) => prefix + id);
          const unexpected =
            affected.reward_events > 0 &&
            (
              await db.query(
                'SELECT 1 FROM reward_events WHERE source_id = $1 AND NOT (reward_key = ANY($2::text[])) LIMIT 1',
                [id, expected],
              )
            ).rowCount !== 0;
          return { id, kind, to, affected, collision, unexpected };
        }),
    );
    const blockers = removed
      .filter(
        ({ to, affected, collision, unexpected }) =>
          collision || unexpected || (!to && hasReferences(affected)),
      )
      .map(({ id }) => id);
    if (apply && blockers.length)
      throw new Error(`Migration bloquée pour : ${blockers.join(', ')}.`);
    if (apply) {
      for (const { id, kind, to } of removed) {
        if (!to) continue;
        for (const [table, column] of references) {
          if (table === 'reward_events') continue;
          await db.query(
            `UPDATE ${table} SET ${column} = $2 WHERE ${column} = $1`,
            [id, to],
          );
        }
        for (const prefix of prefixes(kind)) {
          await db.query(
            'UPDATE reward_events SET source_id = $2, reward_key = $3 WHERE source_id = $1 AND reward_key = $4',
            [id, to, prefix + to, prefix + id],
          );
        }
      }
    }
    await db.query(apply ? 'COMMIT' : 'ROLLBACK');
    return {
      active: active.version,
      candidate: candidate.version,
      added: [...after.keys()].filter((id) => !before.has(id)),
      removed,
      blockers,
      applied: apply,
    };
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  }
}
