import { isAccessible } from './galaxy-model';
import { requirementMet } from './model';
import type { MapNode } from './model';

type Position = { x: number; y: number };

export const systemWidth = 1000;
export const systemHeight = 600;

// The visual catalogue identifies illustrations and composition only.
const pixelStations = new Map([
  ['exp-001', { x: 122, y: 306, asset: 'observatoire' }],
  ['exp-002', { x: 222, y: 156, asset: 'lanceur' }],
  ['exp-003', { x: 404, y: 81, asset: 'portail' }],
  ['exp-004', { x: 614, y: 98, asset: 'automate' }],
  ['exp-005', { x: 791, y: 178, asset: 'nuage' }],
  ['exp-006', { x: 879, y: 330, asset: 'banc' }],
]);

export function hasSystemArt(worldId: string) {
  return worldId === 'world-01';
}

export function planetarySystem(worldId: string, nodes: readonly MapNode[]) {
  const experiments = nodes.filter(({ kind }) => kind === 'experience');
  const optional = nodes.filter(({ kind }) => kind === 'quest');
  const bosses = nodes.filter(({ kind }) => kind === 'boss');
  const mainOrder = new Map(experiments.map(({ id }, index) => [id, index]));

  function point(node: MapNode): Position & { asset?: string } {
    if (node.kind === 'boss') {
      return { x: 863 - bosses.indexOf(node) * 104, y: 476 };
    }
    if (node.kind === 'quest') {
      const index = optional.indexOf(node);
      return {
        x: 135 + index * (596 / Math.max(1, optional.length - 1)),
        y: index % 2 ? 506 : 515,
      };
    }
    const defined = hasSystemArt(worldId)
      ? pixelStations.get(node.id)
      : undefined;
    if (defined) return defined;
    const index = mainOrder.get(node.id) ?? 0;
    const angle =
      Math.PI + (index + 0.5) * (Math.PI / Math.max(1, experiments.length));
    return { x: 500 + Math.cos(angle) * 385, y: 332 + Math.sin(angle) * 248 };
  }

  const points = nodes.map((node) => ({ ...node, ...point(node) }));
  const byId = new Map(points.map((node) => [node.id, node]));
  const routes = points.flatMap((end) =>
    [...new Set(end.prerequisites)].flatMap((id) => {
      const start = byId.get(id);
      // Cross-world dependencies retain their labels in the inspector.
      if (!start) return [];
      const from = mainOrder.get(start.id);
      const to = mainOrder.get(end.id);
      const kind =
        end.kind === 'boss'
          ? 'boss'
          : end.kind === 'quest'
            ? 'quest'
            : from !== undefined && to === from + 1
              ? 'main'
              : 'requirement';
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const control = {
        x: (start.x + end.x) / 2 + dy * (kind === 'main' ? 0.16 : -0.14),
        y: (start.y + end.y) / 2 - dx * (kind === 'main' ? 0.16 : -0.14),
      };
      const destination = `${end.x} ${end.y}`;
      const curve =
        kind === 'quest'
          ? `C ${start.x} 474 ${end.x} 465 ${destination}`
          : kind === 'boss' && start.x < 700
            ? `C ${Math.max(start.x, 190)} ${Math.min(start.y, 98)} 950 36 ${destination}`
            : `Q ${control.x} ${control.y} ${destination}`;
      return [
        {
          start,
          end,
          kind,
          status:
            !isAccessible(end.status) || end.publicationLabel
              ? 'locked'
              : requirementMet(end.status)
                ? 'explored'
                : 'open',
          path: `M ${start.x} ${start.y} ${curve}`,
        },
      ];
    }),
  );
  return { points, routes };
}
