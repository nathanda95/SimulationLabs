import type { Catalog } from '@simulation-academy/content-schema';
import type { NodeProgress, NodeStatus } from '@simulation-academy/domain';

export const statusLabels = {
  locked: 'Verrouillé',
  available: 'Disponible',
  in_progress: 'En cours',
  completed: 'Terminé',
  mastered: 'Maîtrisé',
  unknown: 'Session requise',
} as const;

export type CampaignCatalog = Catalog & {
  publication?: Record<
    string,
    'announced' | 'draft' | 'published' | 'archived'
  >;
};
export type DisplayStatus = NodeStatus | 'unknown';
export type ProgressResponse = {
  catalogMode: Catalog['mode'];
  catalogVersion: string;
  nodes: NodeProgress[];
};
type ActivityKind = 'experience' | 'boss' | 'quest';
const kindLabels = {
  experience: 'Expérience',
  boss: 'Boss',
  quest: 'Quête facultative',
};

export function catalogActivities(catalog: Catalog) {
  function tag<T>(entries: readonly T[], kind: ActivityKind) {
    return entries.map((entry) => ({
      ...entry,
      kind,
      kindLabel: kindLabels[kind],
    }));
  }
  return [
    ...tag(catalog.experiments, 'experience'),
    ...tag(catalog.bosses, 'boss'),
    ...tag(catalog.quests, 'quest'),
  ];
}

export type Activity = ReturnType<typeof catalogActivities>[number];

export type MapNode = {
  id: string;
  title: string;
  status: DisplayStatus;
  number: string;
  kind: ActivityKind | 'world';
  prerequisites: readonly string[];
  publicationLabel?: string;
};

export function positionNodes(nodes: readonly MapNode[]) {
  const columns = Math.min(
    5,
    Math.max(1, Math.ceil(Math.sqrt(nodes.length * 1.65))),
  );
  const rows = Math.max(1, Math.ceil(nodes.length / columns));
  const points = nodes.map((node, index) => {
    const row = Math.floor(index / columns);
    const column = index % columns;
    const rowSize = Math.min(columns, nodes.length - row * columns);
    const slot = row % 2 === 0 ? column : rowSize - column - 1;
    return {
      ...node,
      x: ((slot + 0.5) * 100) / rowSize,
      y: ((row + 0.47) * 100) / rows + (column % 2 === 0 ? 2 : -2) / rows,
      span: 100 / rowSize,
    };
  });
  const pointById = new Map(points.map((point) => [point.id, point]));
  const connections = points.flatMap((end) =>
    end.prerequisites.flatMap((id) => {
      const start = pointById.get(id);
      return start ? [{ start, end }] : [];
    }),
  );
  return { rows, points, connections };
}

export function requirementMet(status: DisplayStatus | undefined) {
  return status === 'completed' || status === 'mastered';
}
