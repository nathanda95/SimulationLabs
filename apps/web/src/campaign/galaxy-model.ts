import { requirementMet } from './model';
import type { DisplayStatus, MapNode } from './model';

// Art-directed coordinates in a normalized star chart. They carry no prerequisites.
const positions = new Map([
  ['world-01', [113, 401]],
  ['world-02', [237, 276]],
  ['world-03', [101, 151]],
  ['world-04', [303, 95]],
  ['world-05', [464, 183]],
  ['world-06', [397, 368]],
  ['world-07', [540, 493]],
  ['world-08', [682, 362]],
  ['world-09', [844, 463]],
  ['world-10', [900, 262]],
  ['world-11', [726, 129]],
  ['world-12', [911, 95]],
]);

export const chartWidth = 1000;
export const chartHeight = 600;
export const isAccessible = (status: DisplayStatus) =>
  status !== 'locked' && status !== 'unknown';

export function chartWorlds(nodes: readonly MapNode[]) {
  const count = nodes.length;
  const points = nodes.map((node, i) => {
    const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
    const fallback =
      count === 1
        ? [500, 280]
        : [500 + Math.cos(angle) * 295, 272 + Math.sin(angle) * 174];
    const [x = 500, y = 280] = positions.get(node.id) ?? fallback;
    return { ...node, x, y };
  });
  const byId = new Map(points.map((point) => [point.id, point]));
  const routes = points.flatMap((end) =>
    end.prerequisites.flatMap((id) => {
      const start = byId.get(id);
      if (!start) return [];
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      return [
        {
          start,
          end,
          path: `M ${start.x} ${start.y} Q ${start.x + dx / 2 - dy * 0.24} ${start.y + dy / 2 + dx * 0.24} ${end.x} ${end.y}`,
          status: requirementMet(end.status)
            ? 'explored'
            : isAccessible(end.status)
              ? 'open'
              : 'locked',
        },
      ];
    }),
  );
  return { points, routes };
}

export type ChartPoint = ReturnType<typeof chartWorlds>['points'][number];

export function newlyAvailable(
  nodes: readonly MapNode[],
  locked: readonly string[],
) {
  return nodes
    .filter((node) => locked.includes(node.id) && isAccessible(node.status))
    .map(({ id }) => id);
}
