import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import { and, eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Client, DatabaseError, Pool } from 'pg';
import { createCatalogSchema } from '@simulation-academy/content-schema';
import { planCatalogMigration } from '../src/content/catalog-migration.ts';
import { loadCatalog } from '../src/progression/catalog.ts';
import { createApp } from '../src/app.ts';
import { createAccount } from '../src/auth/accounts.ts';
import { migrateDatabase } from '../src/db/migrate.ts';
import { userRepository } from '../src/db/repository.ts';
import {
  commitProofs,
  credentials,
  githubConnections,
  sessions,
  medals,
  museumItems,
  museumVersions,
  museumShares,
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
  assert.equal(journal.rows[0].count, 8);
});

test('sessions persistantes, expiration, logout, CSRF et isolation', async () => {
  const origin = 'https://academy.example.invalid';
  const password = 'Mot de passe fictif SA-006';
  const emailA = 'auth-a@example.invalid';
  const emailB = 'auth-b@example.invalid';
  const a = await createAccount(db, {
    email: emailA,
    displayName: 'Compte fictif A',
    password,
  });
  const b = await createAccount(db, {
    email: emailB,
    displayName: 'Compte fictif B',
    password,
  });
  const settings = { db, origin, secureCookies: true };
  const app = createApp(settings);
  const reopened = createApp(settings);
  try {
    assert.equal((await app.inject('/api/me')).statusCode, 401);
    const rejected = await app.inject({
      method: 'POST',
      url: '/api/login',
      headers: { origin: 'https://other.example.invalid' },
      payload: { email: emailA, password },
    });
    assert.equal(rejected.statusCode, 403);
    const login = (email: string, value: string) =>
      app.inject({
        method: 'POST',
        url: '/api/login',
        headers: { origin },
        payload: { email, password: value },
      });
    const invalid = await login(emailA, 'incorrect');
    const unknown = await login('missing@example.invalid', password);
    assert.equal(invalid.statusCode, 401);
    assert.equal(unknown.body, invalid.body);
    assert.equal(invalid.headers['set-cookie'], undefined);
    const signInA = await login(emailA.toUpperCase(), password);
    const signInB = await login(emailB, password);
    assert.equal(signInA.statusCode, 204);
    assert.equal(signInB.statusCode, 204);
    const header = signInA.headers['set-cookie'];
    assert.equal(typeof header, 'string');
    assert.match(String(header), /^__Host-sa_session=[\w-]{43};/);
    for (const flag of [
      'HttpOnly',
      'Secure',
      'SameSite=Lax',
      'Path=/',
      'Max-Age=604800',
    ]) {
      assert(String(header).includes(flag));
    }
    const cookieA = String(header).split(';')[0]!;
    const cookieB = String(signInB.headers['set-cookie']).split(';')[0]!;

    await app.close();
    const me = (cookieValue: string) =>
      reopened.inject({
        url: `/api/me?userId=${b.id}`,
        headers: { cookie: cookieValue },
      });
    const profileA = await me(cookieA);
    assert.equal(profileA.statusCode, 200);
    assert.equal(profileA.headers['cache-control'], 'no-store');
    assert.deepEqual(profileA.json(), {
      id: a.id,
      email: emailA,
      displayName: 'Compte fictif A',
    });

    const [credential] = await db
      .select()
      .from(credentials)
      .where(eq(credentials.userId, a.id));
    const [session] = await db
      .select()
      .from(sessions)
      .where(eq(sessions.userId, a.id));
    assert.match(credential!.passwordHash, /^scrypt-v1:/);
    assert(!credential!.passwordHash.includes(password));
    assert.match(session!.tokenHash, /^[a-f0-9]{64}$/);
    assert(!cookieA.includes(session!.tokenHash));

    const csrf = await reopened.inject({
      method: 'POST',
      url: '/api/logout',
      headers: { cookie: cookieA },
    });
    assert.equal(csrf.statusCode, 403);
    assert.equal((await me(cookieA)).statusCode, 200);
    const logout = await reopened.inject({
      method: 'POST',
      url: '/api/logout',
      headers: { origin, cookie: cookieA },
    });
    assert.equal(logout.statusCode, 204);
    assert.match(String(logout.headers['set-cookie']), /__Host-sa_session=;/);
    assert.equal((await me(cookieA)).statusCode, 401);
    assert.equal((await me(cookieB)).json().id, b.id);

    await db
      .update(sessions)
      .set({ expiresAt: new Date(0) })
      .where(eq(sessions.userId, b.id));
    assert.equal((await me(cookieB)).statusCode, 401);
  } finally {
    await app.close();
    await reopened.close();
  }
});

test('progression authentifiée, verrouillage, démarrage idempotent et isolation après relecture', async () => {
  const origin = 'https://academy.example.invalid';
  const password = 'Mot de passe fictif SA-007';
  const emailA = 'progress-a@example.invalid';
  const emailB = 'progress-b@example.invalid';
  const a = await createAccount(db, {
    email: emailA,
    displayName: 'Compte fictif progression A',
    password,
  });
  const b = await createAccount(db, {
    email: emailB,
    displayName: 'Compte fictif progression B',
    password,
  });
  const catalog = await loadCatalog('fixture');
  const [first, second] = catalog.experiments;
  const quest = catalog.quests[0];
  const boss = catalog.bosses[0];
  assert(first && second && quest && boss);
  const pool = new Pool({ database });
  const options = { db: drizzle(pool), origin, secureCookies: true, catalog };
  const app = createApp(options);
  const reopened = createApp(options);
  try {
    assert.equal((await app.inject('/api/progress')).statusCode, 401);
    const campaign = await app.inject('/api/campaign');
    assert.equal(campaign.statusCode, 200);
    assert.equal(campaign.json().version, catalog.version);
    assert.equal(campaign.json().experiments[0].workshop, undefined);
    async function signIn(email: string) {
      const result = await app.inject({
        method: 'POST',
        url: '/api/login',
        headers: { origin },
        payload: { email, password },
      });
      assert.equal(result.statusCode, 204);
      return String(result.headers['set-cookie']).split(';')[0]!;
    }
    const cookieA = await signIn(emailA);
    const cookieB = await signIn(emailB);
    const workshop = (id: string, cookie?: string) =>
      app.inject({
        url: `/api/lab/${id}`,
        headers: cookie ? { cookie } : {},
      });
    assert.equal((await workshop(first.id)).statusCode, 401);
    assert.equal((await workshop('unknown-activity', cookieA)).statusCode, 404);
    const openWorkshop = await workshop(first.id, cookieA);
    assert.equal(openWorkshop.statusCode, 200);
    assert.deepEqual(openWorkshop.json().content, first.workshop);
    assert.deepEqual(openWorkshop.json().objectives, first.tiers.bronze);
    const lockedWorkshop = await workshop(second.id, cookieB);
    assert.equal(lockedWorkshop.statusCode, 409);
    assert.deepEqual(lockedWorkshop.json(), { error: 'Prérequis incomplets.' });

    async function states(instance: typeof app, cookie: string) {
      const result = await instance.inject({
        url: '/api/progress',
        headers: { cookie },
      });
      assert.equal(result.statusCode, 200);
      const body = result.json<{
        catalogVersion: string;
        catalogMode: string;
        nodes: { nodeId: string; status: string }[];
      }>();
      assert.equal(body.catalogVersion, catalog.version);
      assert.equal(body.catalogMode, catalog.mode);
      return new Map(body.nodes.map(({ nodeId, status }) => [nodeId, status]));
    }
    function start(nodeId: string, requestOrigin = origin) {
      return app.inject({
        method: 'POST',
        url: `/api/progress/${nodeId}/start`,
        headers: { cookie: cookieA, origin: requestOrigin },
      });
    }
    const initial = await states(app, cookieA);
    assert.equal(initial.get(first.id), 'available');
    assert.equal(initial.get(second.id), 'locked');
    assert.equal((await start(second.id)).statusCode, 409);
    assert.equal((await start('unknown-node')).statusCode, 404);
    assert.equal((await start('invalid%20id')).statusCode, 400);
    assert.equal(
      (await start(first.id, 'https://other.example.invalid')).statusCode,
      403,
    );
    assert.deepEqual(await userRepository(db, a.id).listProgress(), []);

    const attempts = await Promise.all([start(first.id), start(first.id)]);
    for (const response of attempts) {
      assert.equal(response.statusCode, 200);
      assert.deepEqual(response.json(), {
        nodeId: first.id,
        status: 'in_progress',
      });
    }
    await app.close();
    assert.equal(
      (await states(reopened, cookieA)).get(first.id),
      'in_progress',
    );
    assert.equal((await states(reopened, cookieB)).get(first.id), 'available');
    assert.equal((await userRepository(db, a.id).listProgress()).length, 1);
    assert.deepEqual(await userRepository(db, b.id).listProgress(), []);

    // Simulate future validation persistence without exposing a validation route.
    await db.insert(medals).values([
      { userId: a.id, experimentId: first.id, tier: 'bronze' },
      { userId: a.id, experimentId: second.id, tier: 'gold' },
    ]);
    const validated = await states(reopened, cookieA);
    assert.equal(validated.get(first.id), 'completed');
    assert.equal(validated.get(second.id), 'mastered');
    assert.equal(validated.get(quest.id), 'available');
    assert.equal(validated.get(boss.id), 'available');
    assert.equal((await states(reopened, cookieB)).get(boss.id), 'locked');
    assert.deepEqual(await userRepository(db, a.id).listRewardEvents(), []);
    const completedStart = await reopened.inject({
      method: 'POST',
      url: `/api/progress/${first.id}/start`,
      headers: { origin, cookie: cookieA },
    });
    assert.deepEqual(completedStart.json(), {
      nodeId: first.id,
      status: 'completed',
    });
  } finally {
    await app.close();
    await reopened.close();
    await pool.end();
  }
});

test('validation Bronze atomique, concurrente, isolée et déblocage du prochain nœud', async () => {
  const origin = 'https://academy.example.invalid';
  const password = 'Mot de passe fictif SA-011';
  const emailA = 'bronze-a@example.invalid';
  const emailB = 'bronze-b@example.invalid';
  const a = await createAccount(db, {
    email: emailA,
    displayName: 'Compte fictif Bronze A',
    password,
  });
  const b = await createAccount(db, {
    email: emailB,
    displayName: 'Compte fictif Bronze B',
    password,
  });
  const catalog = await loadCatalog('fixture');
  const cappedQuest = { ...catalog.quests[0]!, id: 'fixture-capped-quest' };
  catalog.quests.push(cappedQuest);
  const [first, second] = catalog.experiments;
  assert(first && second);
  const pool = new Pool({ database });
  const app = createApp({
    db: drizzle(pool),
    origin,
    secureCookies: true,
    catalog,
  });
  const ownerA = userRepository(db, a.id);
  const ownerB = userRepository(db, b.id);
  try {
    async function signIn(email: string) {
      const result = await app.inject({
        method: 'POST',
        url: '/api/login',
        headers: { origin },
        payload: { email, password },
      });
      assert.equal(result.statusCode, 204);
      return String(result.headers['set-cookie']).split(';')[0]!;
    }
    const cookieA = await signIn(emailA);
    const cookieB = await signIn(emailB);
    const checklist = (indexes: number[]) => ({
      catalogVersion: catalog.version,
      checkedCriteria: indexes,
    });
    const indexes = first.tiers.bronze.map((_, index) => index);
    const full = checklist(indexes);
    const claim = (
      cookie: string,
      nodeId = first.id,
      payload = full,
      requestOrigin = origin,
      tier = 'bronze',
    ) =>
      app.inject({
        method: 'POST',
        url: `/api/experiments/${nodeId}/medals/${tier}/claim`,
        headers: { origin: requestOrigin, cookie },
        payload,
      });
    assert.equal((await claim('', first.id)).statusCode, 401);
    assert.equal(
      (await claim(cookieA, first.id, full, 'https://other.example.invalid'))
        .statusCode,
      403,
    );
    assert.equal(
      (await claim(cookieA, first.id, checklist([0]))).statusCode,
      422,
    );
    assert.equal(
      (await claim(cookieA, first.id, checklist([0, 0]))).statusCode,
      422,
    );
    assert.equal(
      (await claim(cookieA, first.id, { ...full, catalogVersion: '0.0.0' }))
        .statusCode,
      409,
    );
    assert.equal(
      (await claim(cookieA, second.id, checklist([0]))).statusCode,
      409,
    );
    assert.deepEqual(await ownerA.listProgress(), []);

    await client.query(
      'ALTER TABLE reward_events ADD CONSTRAINT fixture_reject_bonus CHECK (xp_delta <> 100) NOT VALID',
    );
    try {
      assert.equal((await claim(cookieA)).statusCode, 500);
      assert.deepEqual(await ownerA.listMedals(), []);
      assert.deepEqual(await ownerA.listRewardEvents(), []);
      assert.deepEqual(await ownerA.listProgress(), []);
    } finally {
      await client.query(
        'ALTER TABLE reward_events DROP CONSTRAINT fixture_reject_bonus',
      );
    }

    const concurrent = await Promise.all([claim(cookieA), claim(cookieA)]);
    assert(concurrent.every(({ statusCode }) => statusCode === 200));
    const claims = concurrent.map((response) =>
      response.json<{ xpGained: number; totalXp: number; status: string }>(),
    );
    assert.deepEqual(
      claims.map(({ xpGained }) => xpGained).sort((a, b) => a - b),
      [0, 100],
    );
    assert(
      claims.every(
        ({ totalXp, status }) => totalXp === 100 && status === 'completed',
      ),
    );
    assert.equal((await claim(cookieA)).json().xpGained, 0);
    assert.equal(
      concurrent.filter((response) => response.json().presentation.fresh)
        .length,
      1,
    );
    assert.equal((await ownerA.listMedals()).length, 1);
    assert.equal((await ownerA.listRewardEvents()).length, 1);
    assert.equal((await ownerA.listProgress())[0]?.status, 'completed');
    assert.deepEqual(await ownerB.listMedals(), []);
    assert.deepEqual(await ownerB.listRewardEvents(), []);

    const unlocked = await app.inject({
      url: '/api/progress',
      headers: { cookie: cookieA },
    });
    const locked = await app.inject({
      url: '/api/progress',
      headers: { cookie: cookieB },
    });
    assert.equal(
      unlocked
        .json()
        .nodes.find((node: { nodeId: string }) => node.nodeId === second.id)
        .status,
      'available',
    );
    assert.equal(
      locked
        .json()
        .nodes.find((node: { nodeId: string }) => node.nodeId === second.id)
        .status,
      'locked',
    );
    const workshop = await app.inject({
      url: `/api/lab/${first.id}`,
      headers: { cookie: cookieA },
    });
    assert.deepEqual(workshop.json().bronze, {
      earned: true,
      totalXp: 100,
      catalogVersion: catalog.version,
    });
    const claimTier = (tier: string) =>
      claim(cookieA, first.id, checklist([0]), origin, tier);
    assert.equal((await claimTier('gold')).statusCode, 409);
    for (const [tier, xp] of [
      ['silver', 50],
      ['gold', 30],
    ] as const) {
      const responses = await Promise.all([claimTier(tier), claimTier(tier)]);
      assert(responses.every((response) => response.statusCode === 200));
      assert.deepEqual(
        responses
          .map((response) => response.json().xpGained)
          .sort((a, b) => a - b),
        [0, xp],
      );
    }
    assert.equal((await claim(cookieA)).json().status, 'mastered');
    const resumed = await app.inject({
      url: `/api/lab/${first.id}`,
      headers: { cookie: cookieA },
    });
    assert.equal(resumed.json().status, 'mastered');
    assert.deepEqual(
      resumed.json().medals.map(({ earned }: { earned: boolean }) => earned),
      [true, true, true],
    );
    assert.equal(await ownerA.totalXp(), 180);
    const boss = catalog.bosses[0]!;
    const nextWorld = catalog.worlds[1]!;
    const completeBoss = (checkedCriteria = [0]) =>
      app.inject({
        method: 'POST',
        url: `/api/bosses/${boss.id}/complete`,
        headers: { origin, cookie: cookieB },
        payload: { catalogVersion: catalog.version, checkedCriteria },
      });
    const readBossProgress = async (nodeId: string) => {
      const response = await app.inject({
        url: '/api/progress',
        headers: { cookie: cookieB },
      });
      return response
        .json<{ nodes: { nodeId: string; status: string }[] }>()
        .nodes.find((node) => node.nodeId === nodeId)?.status;
    };
    const lockedQuest = await app.inject({
      method: 'POST',
      url: `/api/quests/${catalog.quests[0]!.id}/complete`,
      headers: { origin, cookie: cookieB },
      payload: { catalogVersion: catalog.version, checkedCriteria: [0] },
    });
    assert.equal(lockedQuest.statusCode, 409);
    assert.equal(await readBossProgress(boss.id), 'locked');
    assert.equal((await completeBoss()).statusCode, 409);
    assert.equal((await claim(cookieB)).statusCode, 200);
    assert.equal(
      (await claim(cookieB, second.id, checklist([0]))).statusCode,
      200,
    );
    assert.equal(await readBossProgress(boss.id), 'available');
    assert.equal(await readBossProgress(nextWorld.id), 'locked');
    assert.equal((await completeBoss([])).statusCode, 422);
    const wins = await Promise.all([completeBoss(), completeBoss()]);
    assert(wins.every((response) => response.statusCode === 200));
    assert.deepEqual(
      wins.map((response) => response.json().xpGained).sort((a, b) => a - b),
      [0, 250],
    );
    assert.equal(await readBossProgress(boss.id), 'completed');
    assert.equal(await readBossProgress(nextWorld.id), 'available');
    const firstWin = wins
      .map((response) => response.json())
      .find((result) => result.presentation.fresh);
    assert.deepEqual(
      firstWin?.presentation.milestones.filter(
        (entry: { kind: string }) => entry.kind === 'unlock',
      ),
      [{ id: nextWorld.id, title: nextWorld.title, kind: 'unlock' }],
    );
    assert.equal(await ownerB.totalXp(), 450);
    const [quest, otherQuest] = catalog.quests;
    const completeQuest = (nodeId: string, cookie = cookieB) =>
      app.inject({
        method: 'POST',
        url: `/api/quests/${nodeId}/complete`,
        headers: { origin, cookie },
        payload: { catalogVersion: catalog.version, checkedCriteria: [0] },
      });
    assert.equal((await completeQuest('unknown-quest')).statusCode, 404);
    const results = await Promise.all([
      completeQuest(quest!.id),
      completeQuest(quest!.id),
      completeQuest(otherQuest!.id),
    ]);
    assert(results.every((response) => response.statusCode === 200));
    assert.deepEqual(
      results.map((response) => response.json().xpGained).sort((a, b) => a - b),
      [0, 20, 40],
    );
    assert.equal(await ownerB.totalXp(), 510);
    assert.equal(await readBossProgress(quest!.id), 'completed');
    assert.equal(await readBossProgress(otherQuest!.id), 'completed');
    assert.equal((await completeQuest(quest!.id)).json().xpGained, 0);
    const capped = await completeQuest(cappedQuest.id);
    assert.equal(capped.statusCode, 200);
    assert.equal(capped.json().xpGained, 0);
    assert.equal(capped.json().presentation.fresh, true);
    assert.equal(
      (await completeQuest(cappedQuest.id)).json().presentation.fresh,
      false,
    );

    const trophies = (cookie: string) =>
      app.inject({ url: '/api/trophies', headers: { cookie } });
    assert.equal((await trophies('')).statusCode, 401);
    const ledger = await ownerA.listRewardEvents();
    const response = await trophies(cookieA);
    assert.equal(response.statusCode, 200);
    assert.equal(response.headers['cache-control'], 'private, no-store');
    const collection = response.json();
    assert.equal(
      collection.achievements.filter(
        (item: { awardedAt: string | null }) => item.awardedAt,
      ).length,
      1,
    );
    assert(collection.skills[1].awardedAt);
    assert.equal(collection.skills[0].awardedAt, null);
    assert.equal(
      collection.worlds[0].experiments[0].medals[0].awardedAt,
      (await ownerA.listMedals())
        .find((medal) => medal.tier === 'bronze')!
        .awardedAt.toISOString(),
    );
    assert(
      collection.worlds[1].experiments[0].medals[0].requirements.length > 0,
    );
    const otherCollection = (await trophies(cookieB)).json();
    assert(otherCollection.achievements[1].awardedAt);
    assert(otherCollection.skills[0].awardedAt);
    assert.equal(
      otherCollection.worlds[0].experiments[0].medals[1].awardedAt,
      null,
    );
    assert.deepEqual((await trophies(cookieA)).json(), collection);
    assert.deepEqual(await ownerA.listRewardEvents(), ledger);
    assert.equal(await ownerA.totalXp(), 180);
  } finally {
    await app.close();
    await pool.end();
  }
});

test('carnet CRUD, reconnexion, protection CSRF et isolation des notes par propriétaire', async () => {
  const origin = 'https://academy.example.invalid';
  const password = 'Mot de passe fictif SA-012';
  const emailA = 'notes-a@example.invalid';
  const emailB = 'notes-b@example.invalid';
  await createAccount(db, {
    email: emailA,
    displayName: 'Compte fictif notes A',
    password,
  });
  await createAccount(db, {
    email: emailB,
    displayName: 'Compte fictif notes B',
    password,
  });
  const catalog = await loadCatalog('fixture');
  const first = catalog.experiments[0]!;
  const pool = new Pool({ database });
  const app = createApp({
    db: drizzle(pool),
    origin,
    secureCookies: true,
    catalog,
  });
  try {
    async function signIn(email: string) {
      const result = await app.inject({
        method: 'POST',
        url: '/api/login',
        headers: { origin },
        payload: { email, password },
      });
      assert.equal(result.statusCode, 204);
      return String(result.headers['set-cookie']).split(';')[0]!;
    }
    const a = await signIn(emailA);
    const b = await signIn(emailB);
    assert.equal((await app.inject('/api/notes')).statusCode, 401);
    const draft = {
      title: 'Observation fictive',
      bodyMd: '**Repère cyan**\n\n<mark>HTML brut de recette</mark>',
      experimentId: first.id,
    };
    const create = (payload: unknown, from = origin) =>
      app.inject({
        method: 'POST',
        url: '/api/notes',
        headers: {
          origin: from,
          cookie: a,
          'content-type': 'application/json',
        },
        payload: JSON.stringify(payload),
      });
    assert.equal(
      (await create(draft, 'https://other.example.invalid')).statusCode,
      403,
    );
    assert.equal(
      (await create({ ...draft, userId: 'imposé' })).statusCode,
      400,
    );
    assert.equal(
      (await create({ ...draft, experimentId: 'unknown-experiment' }))
        .statusCode,
      422,
    );
    const created = await create(draft);
    assert.equal(created.statusCode, 201);
    const note = created.json();
    const path = `/api/notes/${note.id}`;
    assert.equal(created.headers.location, path);
    assert.equal(created.headers['cache-control'], 'no-store');
    assert.equal(note.userId, undefined);
    assert.equal(note.bodyMd, draft.bodyMd);

    const list = (cookie: string, query = '') =>
      app.inject({ url: '/api/notes' + query, headers: { cookie } });
    assert.equal((await list(a, `?experimentId=${first.id}`)).json().length, 1);
    assert.deepEqual(
      (await list(a, '?experimentId=unknown-experiment')).json(),
      [],
    );
    assert.deepEqual((await list(b)).json(), []);
    assert.deepEqual((await list(a, '?q=REPERE')).json(), [note]);
    assert.deepEqual((await list(b, '?q=REPERE')).json(), []);
    assert.deepEqual((await list(a, '?q=%25')).json(), []);
    const exportNotes = (cookie: string, format: string) =>
      app.inject({
        url: `/api/notes/export?format=${format}`,
        headers: { cookie },
      });
    const json = await exportNotes(a, 'json');
    assert.equal(json.statusCode, 200);
    assert.equal(
      json.headers['content-disposition'],
      'attachment; filename="carnet-simulationlabs.json"',
    );
    assert.equal(json.headers['cache-control'], 'private, no-store');
    assert.deepEqual(json.json(), { schemaVersion: 1, notes: [note] });
    assert.deepEqual((await exportNotes(b, 'json')).json().notes, []);
    const markdown = await exportNotes(a, 'markdown');
    assert.equal(markdown.statusCode, 200);
    assert.equal(
      markdown.headers['content-type'],
      'text/markdown; charset=utf-8',
    );
    assert(markdown.body.includes('**Repère cyan**'));
    assert(markdown.body.includes(first.id));
    assert(!(await exportNotes(b, 'markdown')).body.includes('Repère cyan'));
    assert.equal((await exportNotes('', 'json')).statusCode, 401);
    assert.equal((await exportNotes(a, 'csv')).statusCode, 400);

    assert.equal(
      (await app.inject({ url: path, headers: { cookie: b } })).statusCode,
      404,
    );
    assert.equal(
      (
        await app.inject({
          method: 'PATCH',
          url: path,
          headers: { cookie: b, origin },
          payload: { title: 'Titre fictif étranger' },
        })
      ).statusCode,
      404,
    );
    assert.equal(
      (
        await app.inject({
          method: 'DELETE',
          url: path,
          headers: { cookie: b, origin },
        })
      ).statusCode,
      404,
    );
    assert.equal(
      (
        await app.inject({
          method: 'DELETE',
          url: path,
          headers: { cookie: a },
        })
      ).statusCode,
      403,
    );
    const edited = await app.inject({
      method: 'PATCH',
      url: path,
      headers: { cookie: a, origin },
      payload: { title: 'Observation fictive modifiée' },
    });
    assert.equal(edited.statusCode, 200);
    assert.equal(edited.json().bodyMd, draft.bodyMd);
    assert.equal(edited.json().experimentId, first.id);

    assert.equal(
      (
        await app.inject({
          method: 'POST',
          url: '/api/logout',
          headers: { cookie: a, origin },
        })
      ).statusCode,
      204,
    );
    assert.equal((await list(a)).statusCode, 401);
    const again = await signIn(emailA);
    const persisted = await app.inject({
      url: path,
      headers: { cookie: again },
    });
    assert.equal(persisted.statusCode, 200);
    assert.deepEqual(persisted.json(), edited.json());
    assert.equal(
      (
        await app.inject({
          method: 'DELETE',
          url: path,
          headers: { cookie: again, origin },
        })
      ).statusCode,
      204,
    );
    assert.equal(
      (await app.inject({ url: path, headers: { cookie: again } })).statusCode,
      404,
    );
    assert.deepEqual((await list(again)).json(), []);
  } finally {
    await app.close();
    await pool.end();
  }
});

test('musée CRUD privé, miniature contrôlée et persistance après reconnexion', async () => {
  const origin = 'https://academy.example.invalid';
  const password = 'Mot de passe fictif SA-013';
  const emailA = 'museum-a@example.invalid';
  const emailB = 'museum-b@example.invalid';
  const owner = await createAccount(db, {
    email: emailA,
    displayName: 'Compte fictif musée A',
    password,
  });
  await createAccount(db, {
    email: emailB,
    displayName: 'Compte fictif musée B',
    password,
  });
  const catalog = await loadCatalog('fixture');
  const [first, second] = catalog.experiments;
  assert(first && second);
  const root = await mkdtemp(join(tmpdir(), 'sa-museum-'));
  const artifact = {
    id: 'demo-raylib',
    commit: 'a'.repeat(40),
    digest: `sha256:${'b'.repeat(64)}`,
  };
  const newer = { ...artifact, commit: 'c'.repeat(40) };
  for (const { id, commit } of [artifact, newer]) {
    const directory = join(root, id, commit, 'files');
    await mkdir(directory, { recursive: true });
    await writeFile(
      join(directory, 'index.html'),
      commit === artifact.commit ? 'x' : 'y',
    );
  }
  const publish = (latest: string) =>
    writeFile(
      join(root, 'registry.json'),
      JSON.stringify({
        schemaVersion: 1,
        simulations: {
          [artifact.id]: {
            latest,
            versions: Object.fromEntries(
              [artifact, newer].map((version) => [
                version.commit,
                {
                  ...version,
                  entrypoint: 'index.html',
                  publishedAt: '2026-12-01T10:00:00Z',
                  worldId: first.worldId,
                  toolchain: 'fixture',
                  files: { 'index.html': { size: 1 } },
                },
              ]),
            ),
          },
        },
      }),
    );
  await publish(artifact.commit);
  const pool = new Pool({ database });
  const app = createApp({
    githubFetch: async (input) => {
      const url = new URL(String(input));
      assert.equal(url.origin, 'https://api.github.com');
      if (url.pathname.endsWith('/simulations.yml/runs'))
        return Response.json({
          workflow_runs: [newer, artifact].map((version, index) => ({
            id: index + 10,
            status: index === 0 ? 'in_progress' : 'completed',
            run_attempt: 1,
            head_sha: version.commit,
            created_at: '2026-12-01T10:00:00Z',
          })),
        });
      assert.match(url.pathname, /\/runs\/1[01]\/jobs$/);
      return Response.json({
        jobs: [
          {
            name: `${artifact.id} / web (ready)`,
            status: 'completed',
            conclusion: 'failure',
          },
          {
            name: `${artifact.id} / native (ready)`,
            status: 'in_progress',
            conclusion: null,
          },
          {
            name: 'another-project / web (ready)',
            status: 'completed',
            conclusion: 'success',
          },
        ],
      });
    },
    db: drizzle(pool),
    origin,
    secureCookies: true,
    simulations: { root, assetsOrigin: 'https://assets.example.invalid' },
    editorial: new Map([
      [
        first.id,
        {
          status: 'published',
          lesson: {
            documents: [],
            illustrations: [],
            simulations: [{ projectId: artifact.id, commit: artifact.commit }],
            learningObjectives: [],
          },
          assets: new Map(),
        },
      ],
    ]),
    simulationBindings: [
      {
        userId: owner.id,
        experienceId: first.id,
        projectId: artifact.id,
        target: 'web',
      },
      {
        userId: owner.id,
        experienceId: second.id,
        projectId: 'native-fixture',
        target: 'native',
      },
    ],
    catalog,
  });
  try {
    async function signIn(email: string) {
      const result = await app.inject({
        method: 'POST',
        url: '/api/login',
        headers: { origin },
        payload: { email, password },
      });
      assert.equal(result.statusCode, 204);
      return String(result.headers['set-cookie']).split(';')[0]!;
    }
    const a = await signIn(emailA);
    const b = await signIn(emailB);
    assert.equal((await app.inject('/api/museum')).statusCode, 401);
    const data = {
      experimentId: first.id,
      title: 'Pièce fictive',
      description: 'Signal cyan.',
    };
    const create = (payload: Record<string, unknown>, from = origin) =>
      app.inject({
        method: 'POST',
        url: '/api/museum/items',
        headers: { origin: from, cookie: a },
        payload,
      });
    assert.equal(
      (await create({ ...data, visibility: 'public' })).statusCode,
      400,
    );
    assert.equal(
      (await create({ ...data, thumbnail: 'fixture-non-autorisée' }))
        .statusCode,
      400,
    );
    assert.equal(
      (await create(data, 'https://other.example.invalid')).statusCode,
      403,
    );
    assert.equal(
      (await create({ ...data, experimentId: second.id })).statusCode,
      409,
    );
    assert.equal(
      (
        await create({
          ...data,
          artifact: { ...artifact, digest: newer.commit },
        })
      ).statusCode,
      400,
    );
    const measurement = {
      kind: 'parameter',
      name: 'Rayon',
      unit: 'm',
      value: 12,
    };
    const repeated = [measurement, { ...measurement, name: 'rayon' }];
    assert.equal(
      (await create({ ...data, measurements: repeated })).statusCode,
      400,
    );
    const created = await create({
      ...data,
      artifact,
      tags: ['orbite'],
      measurements: [measurement],
    });
    assert.equal(created.statusCode, 201);
    const entry = created.json();
    assert.equal(entry.visibility, 'private');
    assert.equal(entry.thumbnail, 'orbit-preview');
    assert.equal(entry.userId, undefined);
    assert.equal(entry.publishedVersionId, undefined);
    assert.deepEqual(await userRepository(db, owner.id).listMedals(), []);
    const path = `/api/museum/items/${entry.id}`;
    assert.equal(created.headers.location, path);
    assert.equal(created.headers['cache-control'], 'no-store');
    const list = (cookie: string) =>
      app.inject({ url: '/api/museum', headers: { cookie } });
    assert.deepEqual((await list(a)).json(), [entry]);
    assert.deepEqual((await list(b)).json(), []);
    assert.equal(
      (await app.inject({ url: path, headers: { cookie: b } })).statusCode,
      404,
    );
    assert.equal(
      (
        await app.inject({
          method: 'PATCH',
          url: path,
          headers: { cookie: b, origin },
          payload: { title: 'Pièce étrangère fictive' },
        })
      ).statusCode,
      404,
    );
    assert.equal(
      (
        await app.inject({
          method: 'DELETE',
          url: path,
          headers: { cookie: b, origin },
        })
      ).statusCode,
      404,
    );
    assert.equal(
      (
        await app.inject({
          method: 'PATCH',
          url: path,
          headers: { cookie: a, origin },
          payload: { visibility: 'public' },
        })
      ).statusCode,
      400,
    );
    const updated = await app.inject({
      method: 'PATCH',
      url: path,
      headers: { cookie: a, origin },
      payload: {
        title: 'Pièce fictive modifiée',
        measurements: [{ ...measurement, value: 15 }],
      },
    });
    assert.equal(updated.statusCode, 200);
    assert.equal(updated.json().thumbnail, 'orbit-preview');
    assert.deepEqual(
      updated
        .json()
        .versions.map((version: { title: string }) => version.title),
      ['Pièce fictive modifiée', data.title],
    );
    const previous = updated.json().versions[1];
    assert.deepEqual(previous.tags, ['orbite']);
    assert.deepEqual(previous.measurements, [measurement]);
    assert.equal(updated.json().versions[0].measurements[0].value, 15);
    assert.deepEqual(previous.artifact, artifact);
    const sources = (cookie: string, id = first.id) =>
      app.inject({ url: `/api/lab/${id}/simulations`, headers: { cookie } });
    assert.equal((await sources('')).statusCode, 401);
    assert.deepEqual((await sources(a)).json().personal, {
      state: 'available',
      artifact,
    });
    assert.deepEqual((await sources(b)).json().personal, { state: 'absent' });
    assert.deepEqual((await sources(a, second.id)).json().personal, {
      state: 'native-only',
    });
    const builds = (cookie: string) =>
      app.inject({
        url: `/api/lab/${first.id}/builds`,
        headers: { cookie },
      });
    assert.equal((await builds('')).statusCode, 401);
    assert.equal((await builds(b)).statusCode, 404);
    const history = (await builds(a)).json();
    assert.equal(history.latest, artifact.commit);
    assert(
      history.versions.some(
        (version: { digest: string }) => version.digest === artifact.digest,
      ),
    );
    assert.deepEqual(
      history.attempts.map((attempt: { state: string }) => attempt.state),
      ['failed', 'running', 'failed', 'running'],
    );
    assert.equal(history.attempts[0].commit, newer.commit);
    await publish(newer.commit);
    assert.deepEqual((await sources(a)).json(), {
      demo: { state: 'available', artifact },
      personal: { state: 'available', artifact: newer },
    });

    const foreign = await app.inject({
      url: `/api/simulations/${artifact.id}`,
      headers: { cookie: b },
    });
    assert.equal(foreign.statusCode, 200);
    assert.deepEqual(
      foreign
        .json()
        .versions.map((version: { commit: string }) => version.commit),
      [artifact.commit],
    );
    assert.equal(
      (
        await app.inject({
          url: `/api/simulations/${artifact.id}/${newer.commit}/launch`,
          headers: { cookie: b },
        })
      ).statusCode,
      404,
    );
    const launch = await app.inject({
      url: `/api/simulations/${artifact.id}/${previous.artifact.commit}/launch?${new URLSearchParams({ digest: previous.artifact.digest })}`,
      headers: { cookie: a },
    });
    assert.equal(launch.statusCode, 200);
    assert(launch.json().url.includes(`/${artifact.commit}/`));
    assert(!launch.json().url.includes(`/${newer.commit}/`));
    const shares = `${path}/shares`;
    const share = (cookie: string, versionId = previous.id, from = origin) =>
      app.inject({
        method: 'POST',
        url: shares,
        headers: { cookie, origin: from },
        payload: { versionId },
      });
    assert.equal((await app.inject(`/s/${'z'.repeat(43)}`)).statusCode, 404);
    assert.deepEqual(
      (await app.inject({ url: shares, headers: { cookie: a } })).json(),
      [],
    );
    assert.equal((await share(b)).statusCode, 404);
    assert.equal((await share(a, randomUUID())).statusCode, 404);
    assert.equal(
      (await share(a, previous.id, 'https://other.example.invalid')).statusCode,
      403,
    );
    const published = await share(a);
    assert.equal(published.statusCode, 201);
    const { id: shareId, url } = published.json();
    const publicPath = new URL(url).pathname;
    const token = publicPath.split('/').at(-1)!;
    const assetPath = publicPath + '/files/index.html';
    const page = await app.inject(publicPath);
    assert.equal(page.statusCode, 200);
    assert(page.body.includes(data.title));
    assert(!page.body.includes(updated.json().title));
    assert(page.body.includes('data:image/png;base64,'));
    assert(!page.body.includes(data.description));
    assert(!page.body.includes('<a '));
    assert(page.body.includes('sandbox="allow-scripts"'));
    assert.equal(page.headers['cache-control'], 'private, no-store');
    const sharedAsset = await app.inject({
      url: assetPath,
      headers: { origin: 'null' },
    });
    assert.equal(sharedAsset.statusCode, 200);
    assert.equal(sharedAsset.body, 'x');
    assert.equal(sharedAsset.headers['access-control-allow-origin'], 'null');
    assert.equal(
      (await app.inject(publicPath + '/files/unlisted.wasm')).statusCode,
      404,
    );
    assert.equal(
      (await app.inject({ method: 'POST', url: publicPath })).statusCode,
      404,
    );
    assert.equal(
      (
        await app.inject({
          url: '/api/museum',
          headers: { authorization: `Bearer ${token}` },
        })
      ).statusCode,
      401,
    );
    const [stored] = await db
      .select()
      .from(museumShares)
      .where(eq(museumShares.id, shareId));
    assert.match(stored!.tokenHash, /^[a-f0-9]{64}$/);
    assert(
      !JSON.stringify(
        (await app.inject({ url: shares, headers: { cookie: a } })).json(),
      ).includes(token),
    );
    const revoke = (cookie: string) =>
      app.inject({
        method: 'DELETE',
        url: `${shares}/${shareId}`,
        headers: { cookie, origin },
      });
    assert.equal((await revoke(b)).statusCode, 404);
    assert.equal((await revoke(a)).statusCode, 204);
    assert.equal((await app.inject(publicPath)).statusCode, 404);
    assert.equal((await app.inject(assetPath)).statusCode, 404);
    const expiring = (await share(a)).json();
    await db
      .update(museumShares)
      .set({ expiresAt: new Date(0) })
      .where(eq(museumShares.id, expiring.id));
    const expiredPath = new URL(expiring.url).pathname;
    assert.equal((await app.inject(expiredPath)).statusCode, 404);
    assert.equal(
      (await app.inject(expiredPath + '/files/index.html')).statusCode,
      404,
    );

    // The second experience has no preset thumbnail even after it becomes available.
    await db
      .insert(medals)
      .values({ userId: owner.id, experimentId: first.id, tier: 'bronze' });
    const fallback = await create({ ...data, experimentId: second.id });
    assert.equal(fallback.statusCode, 201);
    assert.equal(fallback.json().thumbnail, null);
    const capture =
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==';
    const captured = await create({ ...data, artifact, capture });
    assert.equal(captured.statusCode, 201);
    const capturedEntry = captured.json();
    assert.match(capturedEntry.thumbnailUrl, /\/thumbnail$/);
    const readCapture = (cookie: string) =>
      app.inject({ url: capturedEntry.thumbnailUrl, headers: { cookie } });
    assert.equal((await readCapture(b)).statusCode, 404);
    const image = await readCapture(a);
    assert.equal(image.headers['content-type'], 'image/png');
    assert.equal(image.rawPayload.toString('base64'), capture);
    assert.equal(
      (
        await app.inject({
          method: 'DELETE',
          url: `/api/museum/items/${capturedEntry.id}`,
          headers: { cookie: a, origin },
        })
      ).statusCode,
      204,
    );

    const fallbackPath = `/api/museum/items/${fallback.json().id}`;
    const fallbackDetail = await app.inject({
      url: fallbackPath,
      headers: { cookie: a },
    });
    const thumbnailShare = await app.inject({
      method: 'POST',
      url: `${fallbackPath}/shares`,
      headers: { cookie: a, origin },
      payload: { versionId: fallbackDetail.json().versions[0].id },
    });
    assert.equal(thumbnailShare.statusCode, 201);
    const thumbnailPage = await app.inject(
      new URL(thumbnailShare.json().url).pathname,
    );
    assert.equal(thumbnailPage.statusCode, 200);
    assert(thumbnailPage.body.includes('data:image/png;base64,'));
    assert(
      thumbnailPage.body.includes('alt="Illustration générique de la pièce"'),
    );

    assert.equal(
      (
        await app.inject({
          method: 'POST',
          url: '/api/logout',
          headers: { cookie: a, origin },
        })
      ).statusCode,
      204,
    );
    assert.equal((await list(a)).statusCode, 401);
    const nextSession = await signIn(emailA);
    const reopened = await app.inject({
      url: path,
      headers: { cookie: nextSession },
    });
    assert.deepEqual(reopened.json(), updated.json());
    assert.equal(
      (
        await app.inject({
          method: 'DELETE',
          url: path,
          headers: { cookie: nextSession, origin },
        })
      ).statusCode,
      204,
    );
    assert.equal(
      (await app.inject({ url: path, headers: { cookie: nextSession } }))
        .statusCode,
      404,
    );
    assert.equal((await list(nextSession)).json().length, 1);
  } finally {
    await app.close();
    await pool.end();
    await rm(root, { recursive: true, force: true });
  }
});

test('GitHub App facultative, OAuth lié à la session, dépôt exact et déconnexion isolée', async () => {
  const origin = 'https://academy.example.invalid';
  const email = 'github-fixture@example.invalid';
  const password = 'Mot de passe fictif SA-021';
  const account = await createAccount(db, {
    email,
    password,
    displayName: 'Recette GitHub',
  });
  const repository = userRepository(db, account.id);
  await repository.start('fixture-experiment-a');
  const root = await mkdtemp(join(tmpdir(), 'sa021-registry-'));
  const commit = 'a'.repeat(40);
  await writeFile(
    join(root, 'registry.json'),
    JSON.stringify({
      schemaVersion: 1,
      simulations: {
        'fixture-experiment-a': {
          latest: commit,
          versions: {
            [commit]: {
              commit,
              digest: `sha256:${'b'.repeat(64)}`,
              entrypoint: 'index.html',
              publishedAt: new Date().toISOString(),
              worldId: 'fixture-world',
              toolchain: 'Fixture',
              files: { 'index.html': { size: 1 } },
            },
          },
        },
      },
    }),
  );
  const token = 'token-interne-fictif';
  let calls = 0;
  let mode = 'accepted';
  const githubFetch: typeof fetch = async (input, init) => {
    calls++;
    const url = new URL(String(input));
    if (url.pathname === '/login/oauth/access_token') {
      assert.equal(init?.method, 'POST');
      const body = init.body as URLSearchParams;
      assert.equal(body.get('repository_id'), '42');
      assert.match(body.get('code_verifier') ?? '', /^[A-Za-z0-9_-]{43}$/);
      return mode === 'error'
        ? Response.json({ error: 'bad_verification_code' })
        : Response.json({ access_token: token, scope: '' });
    }
    assert.equal(
      new Headers(init?.headers).get('authorization'),
      `Bearer ${token}`,
    );
    if (url.pathname === '/user/installations')
      return Response.json({
        installations: [
          {
            id: 8,
            repository_selection: 'selected',
            permissions:
              mode === 'write'
                ? { metadata: 'read', contents: 'write' }
                : { metadata: 'read' },
          },
        ],
      });
    if (url.pathname === '/user/installations/8/repositories')
      return Response.json({
        total_count: 1,
        repositories: [
          {
            id: 42,
            full_name:
              mode === 'wrong' ? 'other/Other' : 'nathanda95/SimulationLabs',
          },
        ],
      });
    assert.equal(url.pathname, '/user');
    return Response.json({ id: 10, login: 'chercheur-fictif' });
  };
  const app = createApp({
    db,
    origin,
    secureCookies: true,
    githubFetch,
    github: {
      clientId: 'fixture-id',
      clientSecret: 'fixture-secret',
      installationId: '8',
      repositoryId: '42',
    },
    simulations: { root, assetsOrigin: 'https://simulation.example.invalid' },
  });
  const unavailable = createApp({ db, origin, secureCookies: true });
  try {
    assert.equal((await app.inject('/api/github/connection')).statusCode, 401);
    async function login() {
      const result = await app.inject({
        method: 'POST',
        url: '/api/login',
        headers: { origin },
        payload: { email, password },
      });
      assert.equal(result.statusCode, 204);
      return result.cookies
        .map(({ name, value }) => `${name}=${value}`)
        .join(';');
    }
    const cookie = await login();
    const otherSession = await login();
    const headers = { origin, cookie };
    const status = () => app.inject({ url: '/api/github/connection', headers });
    assert.equal(
      (
        await unavailable.inject({ url: '/api/github/connection', headers })
      ).json().available,
      false,
    );
    assert.equal(
      (
        await app.inject({
          method: 'POST',
          url: '/api/github/authorize',
          headers: { cookie },
        })
      ).statusCode,
      403,
    );
    async function authorize() {
      const response = await app.inject({
        method: 'POST',
        url: '/api/github/authorize',
        headers,
      });
      assert.equal(response.statusCode, 200);
      const url = new URL(response.json().url);
      assert.equal(url.origin, 'https://github.com');
      assert.equal(url.searchParams.get('scope'), null);
      assert.equal(url.searchParams.get('code_challenge_method'), 'S256');
      assert.match(
        url.searchParams.get('code_challenge') ?? '',
        /^[A-Za-z0-9_-]{43}$/,
      );
      return url.searchParams.get('state')!;
    }
    const callback = (state: string, session = cookie) =>
      app.inject({
        url: `/api/github/callback?state=${state}&code=fixture-code`,
        headers: { cookie: session },
      });
    const first = await authorize();
    assert.equal(
      (await callback(first, otherSession)).headers.location,
      '/settings?github=failed',
    );
    assert.equal(
      (await callback('A'.repeat(43))).headers.location,
      '/settings?github=failed',
    );
    assert.equal(calls, 0);
    for (mode of ['wrong', 'error', 'write']) {
      const result = await callback(await authorize());
      assert.equal(result.headers.location, '/settings?github=failed');
      assert.equal((await status()).json().login, null);
    }
    mode = 'accepted';
    const state = await authorize();
    const success = await callback(state);
    assert.equal(success.headers.location, '/settings?github=connected');
    assert.equal(success.headers['referrer-policy'], 'no-referrer');
    assert.equal(success.headers['cache-control'], 'no-store');
    assert(!JSON.stringify(success.headers).includes(token));
    assert(!success.body.includes(token));
    assert.equal(
      (await callback(state)).headers.location,
      '/settings?github=failed',
    );
    assert.deepEqual((await status()).json(), {
      available: true,
      repository: 'nathanda95/SimulationLabs',
      login: 'chercheur-fictif',
    });
    const simulations = () => app.inject({ url: '/api/simulations', headers });
    const launch = () =>
      app.inject({
        url: `/api/simulations/fixture-experiment-a/${commit}/launch`,
        headers,
      });
    const savedProgress = await repository.listProgress();
    assert.equal((await simulations()).json().length, 1);
    assert.equal((await launch()).statusCode, 200);
    const pending = await authorize();
    assert.equal(
      (
        await app.inject({
          method: 'DELETE',
          url: '/api/github/connection',
          headers,
        })
      ).statusCode,
      204,
    );
    assert.equal(
      (await callback(pending)).headers.location,
      '/settings?github=failed',
    );
    assert.equal((await status()).json().login, null);
    assert.equal(
      (await app.inject({ url: '/api/me', headers })).statusCode,
      200,
    );
    assert.equal((await simulations()).json().length, 1);
    assert.equal((await launch()).statusCode, 200);
    assert.deepEqual(await repository.listProgress(), savedProgress);
  } finally {
    await Promise.all([app.close(), unavailable.close()]);
    await rm(root, { recursive: true, force: true });
  }
});

test('une preuve de commit est privée, manuelle et indépendante des XP', async () => {
  const origin = 'https://academy.example.invalid';
  const password = 'Mot de passe fictif SA-022';
  const emails = ['proof-a@example.invalid', 'proof-b@example.invalid'];
  const first = await createAccount(db, {
    email: emails[0]!,
    password,
    displayName: 'Recette A',
  });
  const second = await createAccount(db, {
    email: emails[1]!,
    password,
    displayName: 'Recette B',
  });
  await db.insert(githubConnections).values({
    userId: first.id,
    githubUserId: '44',
    login: 'chercheur-fictif',
  });
  const a = 'a'.repeat(40);
  const b = 'b'.repeat(40);
  let mode = 'ok';
  let calls = 0;
  const catalog = await loadCatalog('fixture');
  const app = createApp({
    db,
    origin,
    catalog,
    secureCookies: true,
    githubFetch: async (input, init) => {
      calls++;
      const url = new URL(String(input));
      assert.equal(url.origin, 'https://api.github.com');
      assert.match(
        url.pathname,
        /^\/repos\/nathanda95\/SimulationLabs\/commits\/[a-f0-9]{40}$/,
      );
      assert.equal(new Headers(init?.headers).get('authorization'), null);
      if (mode === 'network') throw new Error('réseau simulé');
      if (mode === 'missing') return new Response(null, { status: 404 });
      return new Response(url.pathname.split('/').at(-1));
    },
  });
  const path = '/api/github/proofs/fixture-experiment-a';
  const peer = '/api/github/proofs/fixture-experiment-b';
  const projectPath = 'experiences/fixture-world/fixture-experiment-a';
  try {
    async function login(email: string) {
      const result = await app.inject({
        method: 'POST',
        url: '/api/login',
        headers: { origin },
        payload: { email, password },
      });
      assert.equal(result.statusCode, 204);
      return result.cookies
        .map(({ name, value }) => `${name}=${value}`)
        .join(';');
    }
    const cookie = await login(emails[0]!);
    const other = await login(emails[1]!);
    const read = (owner = cookie, url = path) =>
      app.inject({ url, headers: { cookie: owner } });
    const save = (
      commit: string,
      project: string | null = null,
      owner = cookie,
    ) =>
      app.inject({
        method: 'PUT',
        url: path,
        headers: { cookie: owner, origin },
        payload: { commit, projectPath: project },
      });
    const remove = (owner = cookie) =>
      app.inject({
        method: 'DELETE',
        url: path,
        headers: { cookie: owner, origin },
      });
    assert.equal((await read()).json().proof, null);
    assert.equal(
      (
        await app.inject({
          method: 'PUT',
          url: path,
          headers: { cookie },
          payload: { commit: a, projectPath: null },
        })
      ).statusCode,
      403,
    );
    for (const bad of [
      a.slice(0, 7),
      'javascript:alert(1)',
      `https://github.com.evil.invalid/nathanda95/SimulationLabs/commit/${a}`,
      `https://github.com/nathanda95/SimulationLabs/commit/${a}?next=1`,
    ]) {
      assert.equal((await save(bad)).statusCode, 400);
    }
    assert.equal((await save(a, '../autre')).statusCode, 400);
    assert.equal(calls, 0);
    assert.equal((await save(a, projectPath)).statusCode, 200);
    assert.equal((await read()).json().proof.projectPath, projectPath);
    assert.equal((await read(cookie, peer)).json().proof, null);
    assert.equal((await read(other)).json().proof, null);
    assert.equal((await save(b, null, other)).statusCode, 403);
    assert.equal((await remove(other)).statusCode, 204);
    const sync = (actor = cookie, from = origin) =>
      app.inject({
        method: 'POST',
        url: path + '/sync',
        headers: { cookie: actor, origin: from },
      });
    const beforeSync = calls;
    assert.equal((await sync('', origin)).statusCode, 401);
    assert.equal((await sync(other)).statusCode, 403);
    assert.equal(
      (await sync(cookie, 'https://other.example.invalid')).statusCode,
      403,
    );
    assert.equal(calls, beforeSync);
    await db.insert(githubConnections).values({
      userId: second.id,
      githubUserId: '45',
      login: 'autre-compte-fictif',
    });
    assert.equal((await sync(other)).statusCode, 404);
    assert.deepEqual((await sync()).json(), { githubState: 'confirmed' });
    mode = 'missing';
    assert.deepEqual((await sync()).json(), { githubState: 'missing' });
    const missing = (await read()).json().proof;
    assert.equal(missing.githubState, 'missing');
    assert.equal(missing.sha, a);
    assert.deepEqual((await sync()).json(), { githubState: 'missing' });
    assert.deepEqual((await read()).json().proof, missing);
    mode = 'network';
    assert.equal((await sync()).statusCode, 502);
    assert.deepEqual((await read()).json().proof, missing);

    assert.equal((await read()).json().proof.sha, a);
    mode = 'missing';
    assert.equal((await save(b)).statusCode, 422);
    mode = 'network';
    assert.equal((await save(b)).statusCode, 502);
    assert.equal((await read()).json().proof.sha, a);
    mode = 'ok';
    assert.equal(
      (await save(`https://github.com/nathanda95/SimulationLabs/commit/${b}`))
        .statusCode,
      200,
    );
    assert.equal(
      (
        await app.inject({
          method: 'DELETE',
          url: '/api/github/connection',
          headers: { cookie, origin },
        })
      ).statusCode,
      204,
    );
    assert.equal((await read()).json().proof.sha, b);
    assert.equal((await sync()).statusCode, 403);
    assert.equal((await save(a)).statusCode, 403);
    assert.deepEqual(await userRepository(db, first.id).listRewardEvents(), []);
    assert.deepEqual(await userRepository(db, first.id).listProgress(), []);
    const repoA = userRepository(db, first.id);
    const repoB = userRepository(db, second.id);
    await repoA.recordMedal('fixture-experiment-a', 'bronze', 100);
    await repoB.recordMedal('fixture-experiment-a', 'bronze', 100);
    await db
      .insert(researchNotes)
      .values({ userId: first.id, title: 'Carnet', bodyMd: 'À conserver' });
    await db.insert(museumItems).values({ userId: first.id, title: 'Musée' });
    const reset = (confirmation: string, sendOrigin = true) =>
      app.inject({
        method: 'POST',
        url: '/api/me/reset-advancement',
        headers: sendOrigin ? { cookie, origin } : { cookie },
        payload: { confirmation },
      });
    assert.equal((await reset('RESET', false)).statusCode, 403);
    assert.equal((await reset('non')).statusCode, 400);
    assert.equal(await repoA.totalXp(), 100);
    assert.equal((await reset('RESET')).statusCode, 204);
    assert.equal(await repoA.totalXp(), 0);
    assert.deepEqual(await repoA.listMedals(), []);
    assert.deepEqual(await repoA.listProgress(), []);
    assert.equal(await repoA.countNotes(), 1);
    assert.equal(
      (
        await db
          .select()
          .from(museumItems)
          .where(eq(museumItems.userId, first.id))
      ).length,
      1,
    );
    assert.equal(await repoB.totalXp(), 100);
    assert.equal((await repoB.listMedals()).length, 1);
    assert.equal((await read()).json().proof.sha, b);
    assert.equal((await remove()).statusCode, 204);
    assert.equal((await read()).json().proof, null);
  } finally {
    await app.close();
  }
});

test('prévisualise, refuse les collisions et renomme un ID sans perdre ses données', async () => {
  const raw = await loadCatalog('fixture');
  const original = 'fixture-id-source';
  const renamed = 'fixture-id-target';
  const schema = createCatalogSchema('fixture');
  const active = schema.parse(
    JSON.parse(
      JSON.stringify(raw).replaceAll(raw.experiments[0]!.id, original),
    ),
  );
  const candidate = schema.parse(
    JSON.parse(JSON.stringify(active).replaceAll(original, renamed)),
  );
  const owner = randomUUID();
  await db.insert(users).values({
    id: owner,
    email: 'catalog-rename@example.invalid',
    displayName: 'Recette fictive catalogue',
  });
  await userRepository(db, owner).recordMedal(original, 'bronze', 100);
  await db.insert(researchNotes).values({
    userId: owner,
    experimentId: original,
    title: 'Note fictive',
    bodyMd: 'Observation intacte',
  });
  await db
    .insert(museumItems)
    .values({ userId: owner, experimentId: original, title: 'Pièce fictive' });
  await db
    .insert(commitProofs)
    .values({ userId: owner, nodeId: original, sha: 'a'.repeat(40) });
  const mappings = [{ from: original, to: renamed }];
  const optionless = await planCatalogMigration(
    client,
    active,
    candidate,
    [],
    false,
  );
  assert.deepEqual(optionless.blockers, [original]);
  const preview = await planCatalogMigration(
    client,
    active,
    candidate,
    mappings,
    false,
  );
  assert.deepEqual(preview.blockers, []);
  assert.equal(preview.removed[0]?.affected.research_notes, 1);
  assert.equal(
    (await userRepository(db, owner).listMedals())[0]?.experimentId,
    original,
  );
  assert.equal(await userRepository(db, owner).totalXp(), 100);

  await db
    .insert(progress)
    .values({ userId: owner, nodeId: renamed, status: 'available' });
  await assert.rejects(
    planCatalogMigration(client, active, candidate, mappings, true),
    /Migration bloquée/,
  );
  assert.equal(
    (await userRepository(db, owner).listMedals())[0]?.experimentId,
    original,
  );
  await db
    .delete(progress)
    .where(and(eq(progress.userId, owner), eq(progress.nodeId, renamed)));
  const applied = await planCatalogMigration(
    client,
    active,
    candidate,
    mappings,
    true,
  );
  assert.equal(applied.applied, true);
  assert.equal(
    (await userRepository(db, owner).listMedals())[0]?.experimentId,
    renamed,
  );
  const event = (await userRepository(db, owner).listRewardEvents())[0];
  assert.equal(event?.sourceId, renamed);
  assert.equal(event?.rewardKey, `medal:bronze:${renamed}`);
  assert.equal(await userRepository(db, owner).totalXp(), 100);
  assert.equal(
    (
      await db
        .select()
        .from(researchNotes)
        .where(eq(researchNotes.userId, owner))
    )[0]?.bodyMd,
    'Observation intacte',
  );
  assert.equal(
    (
      await db.select().from(museumItems).where(eq(museumItems.userId, owner))
    )[0]?.experimentId,
    renamed,
  );
  assert.equal(
    (
      await db.select().from(commitProofs).where(eq(commitProofs.userId, owner))
    )[0]?.nodeId,
    renamed,
  );
  assert.deepEqual(
    (await planCatalogMigration(client, active, candidate, [], false)).blockers,
    [],
  );
});
