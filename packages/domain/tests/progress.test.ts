import { expect, test } from 'vitest';
import fixture from '../../../content/campaign.json' with { type: 'json' };
import { createCatalogSchema } from '@simulation-academy/content-schema';
import { computeProgress } from '../src/index.js';

const schema = createCatalogSchema('fixture');
const catalog = schema.parse(fixture);
const world = catalog.worlds[0]!;
const [first, second] = catalog.experiments;
const a = first!.id;
const b = second!.id;
const boss = catalog.bosses[0]!;
const quest = catalog.quests[0]!;

test('le premier nœud est disponible et le graphe linéaire verrouille la suite', () => {
  expect(
    Object.fromEntries(
      computeProgress(catalog, [], []).map(({ nodeId, status }) => [
        nodeId,
        status,
      ]),
    ),
  ).toEqual({
    [world.id]: 'available',
    [a]: 'available',
    [b]: 'locked',
    [boss.id]: 'locked',
    [quest.id]: 'locked',
    'fixture-quest-b': 'locked',
    'fixture-world-next': 'locked',
    'fixture-experiment-next': 'locked',
    'fixture-boss-next': 'locked',
  });
  const result = computeProgress(
    catalog,
    [{ nodeId: a, status: 'in_progress' }],
    [],
  );
  expect(result.find((node) => node.nodeId === a)?.status).toBe('in_progress');
  expect(result.find((node) => node.nodeId === b)?.status).toBe('locked');
});

test('Bronze ouvre les branches et le boss ignore la quête facultative', () => {
  const branch = computeProgress(
    catalog,
    [],
    [{ experimentId: a, tier: 'bronze' }],
  );
  expect(branch.find((node) => node.nodeId === b)?.status).toBe('available');
  expect(branch.find((node) => node.nodeId === quest.id)?.status).toBe(
    'available',
  );
  const result = computeProgress(
    catalog,
    [],
    [
      { experimentId: a, tier: 'bronze' },
      { experimentId: b, tier: 'bronze' },
    ],
  );
  expect(result.find((node) => node.nodeId === boss.id)?.status).toBe(
    'available',
  );
  expect(result.find((node) => node.nodeId === quest.id)?.status).toBe(
    'available',
  );
});

test('Argent ne débloque rien, Or donne mastered et satisfait les dépendances', () => {
  const silver = computeProgress(
    catalog,
    [],
    [{ experimentId: a, tier: 'silver' }],
  );
  expect(silver.find((node) => node.nodeId === b)?.status).toBe('locked');
  const gold = computeProgress(
    catalog,
    [{ nodeId: a, status: 'in_progress' }],
    [{ experimentId: a, tier: 'gold' }],
  );
  expect(gold.find((node) => node.nodeId === a)?.status).toBe('mastered');
  expect(gold.find((node) => node.nodeId === b)?.status).toBe('available');
});

test('le boss débloque le monde suivant et ses activités', () => {
  const nextWorld = {
    ...world,
    id: 'fixture-next-world',
    prerequisites: [boss.id],
  };
  const entry = {
    ...first!,
    id: 'fixture-next-experiment',
    worldId: nextWorld.id,
  };
  const campaign = schema.parse({
    ...catalog,
    worlds: [...catalog.worlds, nextWorld],
    experiments: [...catalog.experiments, entry],
    bosses: [
      ...catalog.bosses,
      {
        ...boss,
        id: 'fixture-next-boss',
        worldId: nextWorld.id,
        prerequisites: [entry.id],
      },
    ],
  });
  expect(
    computeProgress(campaign, [], []).find((node) => node.nodeId === entry.id)
      ?.status,
  ).toBe('locked');
  const result = computeProgress(
    campaign,
    [{ nodeId: boss.id, status: 'completed' }],
    [],
  );
  expect(result.find((node) => node.nodeId === world.id)?.status).toBe(
    'completed',
  );
  expect(result.find((node) => node.nodeId === entry.id)?.status).toBe(
    'available',
  );
});

test('un catalogue cyclique est rejeté avant le calcul des états', () => {
  const cycle = {
    ...catalog,
    worlds: [{ ...world, prerequisites: [boss.id] }],
  };
  expect(
    schema
      .safeParse(cycle)
      .error?.issues.some(({ message }) => message.includes('cycle')),
  ).toBe(true);
});

test('un catalogue sans quête préserve la progression obligatoire', () => {
  const withoutQuests = schema.parse({ ...catalog, quests: [] });
  const earned = [
    { experimentId: a, tier: 'bronze' },
    { experimentId: b, tier: 'bronze' },
  ] as const;
  const progress = computeProgress(withoutQuests, [], earned);
  expect(progress.find(({ nodeId }) => nodeId === boss.id)?.status).toBe(
    'available',
  );
  expect(progress.some(({ nodeId }) => nodeId === quest.id)).toBe(false);
});
