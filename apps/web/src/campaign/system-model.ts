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

const worldArcs = new Map([
  ['world-02', { start: 187, sweep: 166, rise: 242 }],
  ['world-03', { start: 205, sweep: 132, rise: 221 }],
  ['world-04', { start: 345, sweep: -150, rise: 249 }],
  ['world-05', { start: 185, sweep: 154, rise: 245 }],
  ['world-06', { start: 338, sweep: -147, rise: 222 }],
  ['world-07', { start: 201, sweep: 143, rise: 241 }],
  ['world-08', { start: 191, sweep: 157, rise: 259 }],
  ['world-09', { start: 348, sweep: -154, rise: 230 }],
  ['world-10', { start: 183, sweep: 165, rise: 256 }],
  ['world-11', { start: 341, sweep: -148, rise: 241 }],
  ['world-12', { start: 190, sweep: 155, rise: 224 }],
]);

export function hasSystemArt(worldId: string) {
  return worldId === 'world-01' || worldArcs.has(worldId);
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
    const defined =
      worldId === 'world-01' ? pixelStations.get(node.id) : undefined;
    if (defined) return defined;
    const index = mainOrder.get(node.id) ?? 0;
    const profile = worldArcs.get(worldId) ?? {
      start: 185,
      sweep: 166,
      rise: 248,
    };
    const position =
      experiments.length === 1 ? 0.5 : index / (experiments.length - 1);
    const angle = ((profile.start + position * profile.sweep) * Math.PI) / 180;
    if (experiments.length > 6) {
      const along = profile.sweep > 0 ? position : 1 - position;
      return {
        x: 118 + 764 * along,
        y:
          318 -
          Math.sin(Math.PI * position) * (profile.rise - 17) +
          (index % 2 ? 11 : -11),
      };
    }
    return {
      x: 500 + Math.cos(angle) * 377,
      y: 333 + Math.sin(angle) * profile.rise,
    };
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
