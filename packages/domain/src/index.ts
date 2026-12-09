import type { EditorialLesson } from '@simulation-academy/content-schema/editorial';
import type {
  Catalog,
  MedalTier,
  WorkshopContent,
} from '@simulation-academy/content-schema';

export type NodeStatus =
  'locked' | 'available' | 'in_progress' | 'completed' | 'mastered';
export type NodeProgress = { nodeId: string; status: NodeStatus };
export type EarnedMedal = {
  experimentId: string;
  tier: MedalTier;
};

export function computeProgress(
  catalog: Catalog,
  progress: readonly NodeProgress[],
  medals: readonly EarnedMedal[],
): NodeProgress[] {
  const started = new Set<string>();
  const completed = new Set<string>();
  const mastered = new Set<string>();

  for (const { nodeId, status } of progress) {
    if (status === 'in_progress') started.add(nodeId);
    if (status === 'completed' || status === 'mastered') completed.add(nodeId);
    if (status === 'mastered') mastered.add(nodeId);
  }
  for (const { experimentId, tier } of medals) {
    if (tier === 'bronze' || tier === 'gold') completed.add(experimentId);
    if (tier === 'gold') mastered.add(experimentId);
  }
  for (const boss of catalog.bosses) {
    if (completed.has(boss.id)) completed.add(boss.worldId);
  }

  const unlockedWorlds = new Set(
    catalog.worlds
      .filter(
        (world) =>
          completed.has(world.id) ||
          world.prerequisites.every((id) => completed.has(id)),
      )
      .map((world) => world.id),
  );

  const activities = [
    ...catalog.experiments,
    ...catalog.bosses,
    ...catalog.quests,
  ];
  const states = (id: string, unlocked: boolean): NodeProgress => {
    if (mastered.has(id)) return { nodeId: id, status: 'mastered' };
    if (completed.has(id)) return { nodeId: id, status: 'completed' };
    if (started.has(id)) return { nodeId: id, status: 'in_progress' };
    return { nodeId: id, status: unlocked ? 'available' : 'locked' };
  };

  return [
    ...catalog.worlds.map(({ id }) => states(id, unlockedWorlds.has(id))),
    ...activities.map(({ id, worldId, prerequisites }) =>
      states(
        id,
        unlockedWorlds.has(worldId) &&
          prerequisites.every((dependency) => completed.has(dependency)),
      ),
    ),
  ];
}

export const medalOrder = ['bronze', 'silver', 'gold'] as const;
export const medalXp = { bronze: 100, silver: 50, gold: 30 } satisfies Record<
  MedalTier,
  number
>;
export const bronzeXp = medalXp.bronze;

export type WorkshopMedal = {
  tier: MedalTier;
  criteria: string[];
  earned: boolean;
};

export type RewardMilestone = {
  id: string;
  title: string;
  kind: 'success' | 'skill' | 'unlock';
};

export type BronzeClaim = {
  status: 'completed' | 'mastered';
  xpGained: number;
  totalXp: number;
  presentation?: {
    fresh: boolean;
    milestones: RewardMilestone[];
  };
};

export type WorkshopDetails = {
  status: Exclude<NodeStatus, 'locked'>;
  objectives: string[];
  content?: WorkshopContent;
  lesson?: EditorialLesson;
  medals?: WorkshopMedal[];
  boss?: { catalogVersion: string };
  quest?: { catalogVersion: string };
  bronze?: { earned: boolean; totalXp: number; catalogVersion: string };
};

export type NoteDraft = {
  title: string;
  bodyMd: string;
  experimentId: string | null;
};

export type ResearchNote = NoteDraft & { id: string; updatedAt: string };

export type MuseumDraft = {
  title: string;
  description: string;
  experimentId: string;
};
export type MuseumPiece = Omit<MuseumDraft, 'experimentId'> & {
  id: string;
  experimentId: string | null;
  visibility: 'private';
  tags: string[];
  createdAt: string;
  thumbnail: 'orbit-preview' | null;
  thumbnailUrl?: string;
};

export type MuseumArtifact = { id: string; commit: string; digest: string };

export type WorkshopSimulation =
  | { state: 'absent' | 'native-only' | 'unavailable' }
  | { state: 'available'; artifact: MuseumArtifact };

export type WorkshopSimulations = {
  demo: WorkshopSimulation;
  personal: WorkshopSimulation;
};

export type BuildAttempt = {
  runId: number;
  commit: string;
  createdAt: string;
  target: 'web' | 'native';
  state: 'running' | 'built' | 'failed' | 'cancelled';
};

export type BuildHistory = {
  projectId: string;
  ciAvailable: boolean;
  latest: string | null;
  versions: { commit: string; digest: string; publishedAt: string }[];
  attempts: BuildAttempt[];
  proof: { commit: string; url: string } | null;
};

export type MuseumMeasurement = {
  kind: 'parameter' | 'metric';
  name: string;
  unit: string;
  value: number;
};

export function museumMeasurementKey(
  measurement: Pick<MuseumMeasurement, 'kind' | 'name'>,
) {
  return `${measurement.kind}:${measurement.name.normalize('NFKC').toLocaleLowerCase('fr')}`;
}

export type MuseumVersion = Pick<
  MuseumPiece,
  'title' | 'description' | 'thumbnail' | 'thumbnailUrl'
> & {
  id: string;
  sequence: number;
  createdAt: string;
  tags: string[];
  measurements: MuseumMeasurement[];
  artifact: MuseumArtifact | null;
};

export type MuseumDetail = MuseumPiece & { versions: MuseumVersion[] };

export type DashboardActivity = {
  id: string;
  title: string;
  worldTitle: string;
  summary: string;
};
export type DashboardSummary = {
  firstVisit: boolean;
  catalogMode: Catalog['mode'];
  totalXp: number;
  experiments: { completed: number; total: number };
  bosses: { completed: number; total: number };
  medalCount: number;
  noteCount: number;
  resume: DashboardActivity | null;
  resumedMissionStartedAt: string | null;
  next: DashboardActivity | null;
  victory:
    | (DashboardActivity & { tier: EarnedMedal['tier']; awardedAt: string })
    | null;
  recentPieces: MuseumPiece[];
};

export type TrophyEntry = {
  id: string;
  title: string;
  description: string;
  awardedAt: string | null;
};

export type TrophyMedal = {
  tier: MedalTier;
  criteria: string[];
  awardedAt: string | null;
  requirements: string[];
};

export type TrophyCollection = {
  fixture: boolean;
  achievements: TrophyEntry[];
  skills: TrophyEntry[];
  worlds: {
    id: string;
    title: string;
    experiments: { id: string; title: string; medals: TrophyMedal[] }[];
  }[];
};

export function projectTrophyEntries(
  definitions: NonNullable<Catalog['achievements']>,
  events: readonly { rewardKey: string; sourceId: string; createdAt: Date }[],
): TrophyEntry[] {
  return definitions.map(({ id, title, description, rule }) => {
    const prefix =
      rule.event === 'boss' || rule.event === 'quest'
        ? rule.event
        : `medal:${rule.event}`;
    let first: Date | undefined;
    for (const event of events) {
      if (
        event.rewardKey !== `${prefix}:${event.sourceId}` ||
        (rule.nodeId && event.sourceId !== rule.nodeId)
      )
        continue;
      if (!first || event.createdAt < first) first = event.createdAt;
    }
    return { id, title, description, awardedAt: first?.toISOString() ?? null };
  });
}

export function filterResearchNotes(
  notes: readonly ResearchNote[],
  query: string,
) {
  const normalize = (value: string) =>
    value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const term = normalize(query.trim());
  return notes.filter(
    ({ title, bodyMd }) =>
      normalize(title).includes(term) || normalize(bodyMd).includes(term),
  );
}
