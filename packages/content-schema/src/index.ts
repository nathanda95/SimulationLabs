import { z } from 'zod';

export const catalogIdSchema = z
  .string()
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    'ID invalide (slug ASCII en minuscules).',
  );
const id = catalogIdSchema;
const text = z.string().trim().min(1);
const prerequisites = z.array(id);
const objectiveList = z.array(text).min(1);
const entry = { id, title: text, summary: text, prerequisites };
const activity = { ...entry, worldId: id };

const block = z.strictObject({
  kind: z.enum(['text', 'question', 'observation']),
  title: text,
  body: text,
});
const workshopSchema = z.strictObject({
  demo: z.literal('orbit-preview').optional(),
  tabs: z.strictObject({
    mission: z.array(block).optional(),
    cours: z.array(block).optional(),
    simulation: z.array(block).optional(),
    defis: z.array(block).optional(),
    carnet: z.array(block).optional(),
    code: z.array(block).optional(),
  }),
  hints: z.array(text).optional(),
});

export type WorkshopContent = z.infer<typeof workshopSchema>;

export const medalTierSchema = z.enum(['bronze', 'silver', 'gold']);
export type MedalTier = z.infer<typeof medalTierSchema>;

const trophyRule = z.strictObject({
  event: z.enum(['bronze', 'silver', 'gold', 'boss', 'quest']),
  nodeId: id.optional(),
});
const trophyEntry = z.strictObject({
  id,
  title: text,
  description: text,
  rule: trophyRule,
});

const documentSchema = z.strictObject({
  schemaVersion: z.literal(1),
  version: z
    .string()
    .regex(/^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/),
  mode: z.enum(['fixture', 'production']),
  worlds: z.array(z.strictObject(entry)).min(1),
  experiments: z
    .array(
      z.strictObject({
        ...activity,
        workshop: workshopSchema.optional(),
        estimatedMinutes: z.number().int().positive().optional(),
        medalXp: z
          .partialRecord(medalTierSchema, z.number().int().min(0).max(100000))
          .optional(),
        tiers: z.strictObject({
          bronze: objectiveList,
          silver: objectiveList.optional(),
          gold: objectiveList.optional(),
        }),
      }),
    )
    .min(1),
  bosses: z
    .array(
      z.strictObject({
        ...activity,
        objectives: objectiveList,
      }),
    )
    .min(1),
  achievements: z.array(trophyEntry).optional(),
  skills: z.array(trophyEntry).optional(),
  questXpCap: z.number().int().min(0).max(100000).optional(),
  quests: z.array(
    z.strictObject({
      ...activity,
      objectives: objectiveList,
      xp: z.number().int().min(0).max(100000).optional(),
    }),
  ),
});

export type Catalog = z.infer<typeof documentSchema>;
export type CatalogMode = Catalog['mode'];

type Collection = 'worlds' | 'experiments' | 'bosses' | 'quests';

function hasCycle(graph: ReadonlyMap<string, readonly string[]>) {
  const dependents = new Map<string, string[]>();
  const remaining = new Map<string, number>();
  const ready: string[] = [];
  for (const [node, dependencies] of graph) {
    remaining.set(node, dependencies.length);
    if (dependencies.length === 0) ready.push(node);
    for (const dependency of dependencies) {
      const nodes = dependents.get(dependency) ?? [];
      nodes.push(node);
      dependents.set(dependency, nodes);
    }
  }

  let visited = 0;
  while (ready.length > 0) {
    const node = ready.pop()!;
    visited++;
    for (const dependent of dependents.get(node) ?? []) {
      const count = remaining.get(dependent)! - 1;
      remaining.set(dependent, count);
      if (count === 0) ready.push(dependent);
    }
  }
  return visited !== graph.size;
}

export function createCatalogSchema(mode: CatalogMode) {
  return documentSchema.superRefine((catalog, ctx) => {
    const issue = (path: (string | number)[], message: string) =>
      ctx.addIssue({ code: 'custom', path, message });

    if (catalog.mode !== mode) issue(['mode'], `Mode attendu : ${mode}.`);
    const officialCounts = { worlds: 12, experiments: 69, bosses: 12 } as const;
    if (mode === 'production') {
      for (const [collection, total] of Object.entries(officialCounts)) {
        const key = collection as keyof typeof officialCounts;
        if (catalog[key].length !== total)
          issue([key], `Total attendu en production : ${total}.`);
      }
    }

    const collections = ['worlds', 'experiments', 'bosses', 'quests'] as const;
    const ids = new Map<string, Collection>();
    for (const kind of collections) {
      catalog[kind].forEach((node, index) => {
        if (ids.has(node.id))
          issue([kind, index, 'id'], `ID dupliqué : ${node.id}.`);
        ids.set(node.id, kind);
      });
    }

    for (const kind of ['achievements', 'skills'] as const) {
      const seen = new Set<string>();
      catalog[kind]?.forEach(({ id, rule }, index) => {
        if (seen.has(id)) issue([kind, index, 'id'], `ID dupliqué : ${id}.`);
        seen.add(id);
        const collection =
          rule.event === 'boss'
            ? 'bosses'
            : rule.event === 'quest'
              ? 'quests'
              : 'experiments';
        if (rule.nodeId && ids.get(rule.nodeId) !== collection)
          issue(
            [kind, index, 'rule', 'nodeId'],
            'Activité incompatible avec la preuve.',
          );
      });
    }

    const graph = new Map<string, string[]>();
    const bossWorlds = new Set<string>();
    for (const kind of collections) {
      catalog[kind].forEach((node, index) => {
        const path = [kind, index];
        const dependencies = new Set<string>();
        node.prerequisites.forEach((prerequisite, refIndex) => {
          const refPath = [...path, 'prerequisites', refIndex];
          const target = ids.get(prerequisite);
          if (!target) {
            issue(refPath, `Prérequis inconnu : ${prerequisite}.`);
            return;
          }
          if (dependencies.has(prerequisite))
            issue(refPath, `Prérequis dupliqué : ${prerequisite}.`);
          if (kind === 'worlds' && target !== 'bosses')
            issue(refPath, 'La transition vers un monde dépend d’un boss.');
          if (kind !== 'quests' && target === 'quests')
            issue(refPath, 'Une quête ne peut pas bloquer la campagne.');
          dependencies.add(prerequisite);
        });

        if ('worldId' in node && typeof node.worldId === 'string') {
          if (ids.get(node.worldId) !== 'worlds')
            issue([...path, 'worldId'], `Monde inconnu : ${node.worldId}.`);
          else dependencies.add(node.worldId);
          if (kind === 'bosses') {
            if (bossWorlds.has(node.worldId))
              issue([...path, 'worldId'], 'Ce monde possède déjà un boss.');
            bossWorlds.add(node.worldId);
          }
        }
        graph.set(node.id, [...dependencies]);
      });
    }

    catalog.worlds.forEach((world, index) => {
      if (!bossWorlds.has(world.id))
        issue(['worlds', index, 'id'], 'Ce monde doit posséder un boss.');
    });

    if (hasCycle(graph))
      issue([], 'Le graphe des prérequis contient un cycle.');
  });
}
