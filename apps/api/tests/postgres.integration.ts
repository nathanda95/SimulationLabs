import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Client, DatabaseError } from 'pg';
import { migrateDatabase } from '../src/db/migrate.ts';
import { userRepository } from '../src/db/repository.ts';
import {
  medals,
  museumItems,
  museumVersions,
  progress,
  researchNotes,
  rewardEvents,
  users,
} from '../src/db/schema.ts';

if (!process.env.PGDATABASE)
  throw new Error('Renseigner PGDATABASE pour la recette PostgreSQL.');

const database = `sa005_test_${randomUUID().replaceAll('-', '')}`;
const admin = new Client();
const client = new Client({ database });
const db = drizzle(client);
let databaseCreated = false;
let clientConnected = false;

before(async () => {
  await admin.connect();
  await admin.query(`CREATE DATABASE "${database}"`);
  databaseCreated = true;
  await client.connect();
  clientConnected = true;
});

after(async () => {
  try {
    if (clientConnected) await client.end();
    if (databaseCreated) await admin.query(`DROP DATABASE "${database}"`);
  } finally {
    await admin.end();
  }
});

test('migration fraîche concurrente, contraintes, isolation et réexécution', async () => {
  const fresh = await client.query(
    "SELECT to_regclass('public.users') AS users",
  );
  assert.equal(fresh.rows[0].users, null);

  const concurrent = new Client({ database });
  await concurrent.connect();
  try {
    const results = await Promise.allSettled([
      migrateDatabase(client),
      migrateDatabase(concurrent),
    ]);
    for (const result of results)
      if (result.status === 'rejected') throw result.reason;
  } finally {
    await concurrent.end();
  }

  const [alice, bob] = await db
    .insert(users)
    .values([
      { email: 'alice@example.invalid', displayName: 'Alice fictive' },
      { email: 'bob@example.invalid', displayName: 'Bob fictif' },
    ])
    .returning();
  assert(alice && bob);
  const a = userRepository(db, alice.id);
  const b = userRepository(db, bob.id);
  const nodeId = 'fixture-experiment-a';
  const userProgress = {
    userId: alice.id,
    nodeId,
    status: 'completed',
  } as const;
  const medal = {
    userId: alice.id,
    experimentId: nodeId,
    tier: 'bronze',
  } as const;
  const reward = {
    userId: alice.id,
    rewardKey: 'fixture-bronze',
    sourceId: nodeId,
    xpDelta: 100,
  };

  const sqlError = (code: string) => (error: unknown) =>
    error instanceof Error &&
    error.cause instanceof DatabaseError &&
    error.cause.code === code;
  await assert.rejects(
    db
      .insert(users)
      .values({ email: alice.email, displayName: 'Doublon fictif' }),
    sqlError('23505'),
  );
  await assert.rejects(
    db.insert(progress).values({ ...userProgress, userId: randomUUID() }),
    sqlError('23503'),
  );
  await db
    .insert(progress)
    .values([
      userProgress,
      { ...userProgress, userId: bob.id, status: 'in_progress' },
    ]);
  await assert.rejects(
    db.insert(progress).values(userProgress),
    sqlError('23505'),
  );
  await db.insert(medals).values(medal);
  await assert.rejects(db.insert(medals).values(medal), sqlError('23505'));
  await db
    .insert(rewardEvents)
    .values([reward, { ...reward, userId: bob.id, xpDelta: 10 }]);
  await assert.rejects(
    db.insert(rewardEvents).values(reward),
    sqlError('23505'),
  );
  assert.deepEqual(
    (await a.listProgress()).map((row) => row.status),
    ['completed'],
  );
  assert.deepEqual(
    (await b.listProgress()).map((row) => row.status),
    ['in_progress'],
  );
  assert.equal((await a.listMedals()).length, 1);
  assert.deepEqual(await b.listMedals(), []);
  assert.deepEqual(
    (await a.listRewardEvents()).map((row) => row.xpDelta),
    [100],
  );
  assert.deepEqual(
    (await b.listRewardEvents()).map((row) => row.xpDelta),
    [10],
  );

  const [note] = await db
    .insert(researchNotes)
    .values({
      userId: alice.id,
      title: 'Note fictive',
      bodyMd: 'Observation fictive',
    })
    .returning();
  assert(note);
  assert.equal(await b.getNote(note.id), undefined);
  assert.equal(await b.updateNote(note.id, 'Écriture étrangère'), undefined);
  assert.equal((await a.getNote(note.id))?.bodyMd, note.bodyMd);
  assert.equal(
    (await a.updateNote(note.id, 'Observation modifiée'))?.bodyMd,
    'Observation modifiée',
  );

  const [item, otherItem] = await db
    .insert(museumItems)
    .values([
      { userId: alice.id, title: 'Pièce fictive' },
      { userId: bob.id, title: 'Autre pièce fictive' },
    ])
    .returning();
  assert(item && otherItem);
  assert.equal(item.visibility, 'private');
  const [version] = await db
    .insert(museumVersions)
    .values({ itemId: item.id, metadataJson: {} })
    .returning();
  assert(version);
  await assert.rejects(
    db
      .update(museumItems)
      .set({ publishedVersionId: version.id })
      .where(eq(museumItems.id, otherItem.id)),
    sqlError('23503'),
  );
  await db
    .update(museumItems)
    .set({ publishedVersionId: version.id })
    .where(eq(museumItems.id, item.id));
  assert.equal(await b.getMuseumItem(item.id), undefined);
  assert.deepEqual(await b.listMuseumVersions(item.id), []);
  assert.equal(
    (await a.listMuseumVersions(item.id))[0]?.version.id,
    version.id,
  );

  await migrateDatabase(client);
  assert.equal((await a.getNote(note.id))?.bodyMd, 'Observation modifiée');
  assert.equal(
    (await a.getMuseumItem(item.id))?.publishedVersionId,
    version.id,
  );
  const journal = await client.query(
    'SELECT count(*)::int AS count FROM drizzle.__drizzle_migrations',
  );
  assert.equal(journal.rows[0].count, 1);
});
