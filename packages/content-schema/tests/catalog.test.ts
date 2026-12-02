import { expect, test } from 'vitest';
import fixture from '../../../content/campaign.json' with { type: 'json' };
import { createCatalogSchema } from '../src/index.js';

const fixtureSchema = createCatalogSchema('fixture');
const productionSchema = createCatalogSchema('production');

function issues(catalog: unknown, schema = fixtureSchema) {
  const result = schema.safeParse(catalog);
  expect(result.success).toBe(false);
  return result.error?.issues ?? [];
}

test('le manifeste fictif se charge explicitement en mode fixture', () => {
  const catalog = fixtureSchema.parse(fixture);
  expect(catalog.mode).toBe('fixture');
  expect(catalog.worlds).toHaveLength(2);
  expect(catalog.experiments).toHaveLength(3);
  expect(catalog.bosses).toHaveLength(2);
  expect(catalog.quests).toHaveLength(2);
});

test('la production refuse le marqueur fixture et contrôle les totaux même si le document est renommé', () => {
  expect(issues(fixture, productionSchema)).toContainEqual(
    expect.objectContaining({ path: ['mode'] }),
  );
  expect(
    issues({ ...fixture, mode: 'production' }, productionSchema).map(
      ({ path }) => path,
    ),
  ).toEqual([['worlds'], ['experiments'], ['bosses']]);
  expect(issues({ ...fixture, mode: 'production' })).toContainEqual(
    expect.objectContaining({ path: ['mode'] }),
  );
});

test('une structure synthétique aux totaux attendus passe en mode production', () => {
  const metadata = {
    title: 'Donnée synthétique de test',
    summary: 'Test du schéma.',
    prerequisites: [],
  };
  const worlds = Array.from({ length: 12 }, (_, index) => ({
    ...metadata,
    id: `test-world-${index}`,
  }));
  const experiments = Array.from({ length: 69 }, (_, index) => ({
    ...metadata,
    id: `test-experiment-${index}`,
    worldId: `test-world-${index % 12}`,
    tiers: { bronze: ['Objectif synthétique.'] },
  }));
  const bosses = worlds.map((world, index) => ({
    ...metadata,
    id: `test-boss-${index}`,
    worldId: world.id,
    prerequisites: [`test-experiment-${index}`],
    objectives: ['Objectif synthétique.'],
  }));
  expect(
    productionSchema.safeParse({
      ...fixture,
      mode: 'production',
      worlds,
      experiments,
      bosses,
      quests: [],
      achievements: [],
      skills: [],
    }).success,
  ).toBe(true);
});

test('signale les IDs hors format et les doublons entre catégories', () => {
  const malformed = fixtureSchema.parse(fixture);
  malformed.experiments[0]!.id = 'Identifiant invalide';
  expect(issues(malformed)).toContainEqual(
    expect.objectContaining({ path: ['experiments', 0, 'id'] }),
  );

  const duplicate = fixtureSchema.parse(fixture);
  duplicate.quests[0]!.id = 'fixture-boss';
  expect(issues(duplicate)).toContainEqual(
    expect.objectContaining({
      path: ['quests', 0, 'id'],
      message: expect.stringContaining('ID dupliqué'),
    }),
  );
});

test('localise les références de monde et de prérequis absentes', () => {
  const catalog = fixtureSchema.parse(fixture);
  catalog.experiments[0]!.worldId = 'monde-absent';
  catalog.quests[0]!.prerequisites = ['noeud-absent'];
  expect(issues(catalog).map(({ path }) => path)).toEqual([
    ['experiments', 0, 'worldId'],
    ['quests', 0, 'prerequisites', 0],
  ]);
});

test.each([
  ['direct', 'fixture-experiment-a'],
  ['indirect', 'fixture-experiment-b'],
])('rejette un cycle %s dans les expériences', (_, prerequisite) => {
  const catalog = fixtureSchema.parse(fixture);
  catalog.experiments[0]!.prerequisites = [prerequisite];
  expect(issues(catalog)).toContainEqual(
    expect.objectContaining({ message: expect.stringContaining('cycle') }),
  );
});

test('rejette un monde verrouillé derrière son propre boss', () => {
  const catalog = fixtureSchema.parse(fixture);
  catalog.worlds[0]!.prerequisites = ['fixture-boss'];
  expect(issues(catalog)).toContainEqual(
    expect.objectContaining({ message: expect.stringContaining('cycle') }),
  );
});

test('rejette une quête bloquante et les prérequis répétés', () => {
  const catalog = fixtureSchema.parse(fixture);
  catalog.bosses[0]!.prerequisites.push(
    'fixture-quest',
    'fixture-experiment-a',
  );
  expect(issues(catalog).map(({ message }) => message)).toEqual([
    expect.stringContaining('quête'),
    expect.stringContaining('dupliqué'),
  ]);
});

test('rejette une version de schéma inconnue, une version de contenu invalide et des objectifs Bronze vides', () => {
  const catalog = fixtureSchema.parse(fixture);
  catalog.experiments[0]!.tiers.bronze = [];
  expect(
    issues({ ...catalog, schemaVersion: 2, version: 'v1' }).map(
      ({ path }) => path,
    ),
  ).toEqual([
    ['schemaVersion'],
    ['version'],
    ['experiments', 0, 'tiers', 'bronze'],
  ]);
});
