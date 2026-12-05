import { useState } from 'react';
import type { CSSProperties } from 'react';
import { Button, Card } from '@simulation-academy/ui';
import { Planet } from './planet';
import { positionNodes, statusLabels } from './model';
import type { MapNode } from './model';

function NodeLabel({ node }: { node: MapNode }) {
  return (
    <>
      {node.kind === 'world' ? (
        <Planet worldId={node.id} status={node.status} />
      ) : (
        <span className="sa-world-orb" aria-hidden="true">
          {node.kind === 'boss'
            ? '⬡'
            : node.kind === 'quest'
              ? '✧'
              : node.number}
        </span>
      )}
      <span className="campaign-node-title">{node.title}</span>
      <small>{node.publicationLabel ?? statusLabels[node.status]}</small>
    </>
  );
}

export function CampaignGraph({
  nodes,
  worldLinks,
  selectedId,
  onSelect,
}: {
  nodes: readonly MapNode[];
  worldLinks?: boolean;
  selectedId?: string;
  onSelect?: (id: string) => void;
}) {
  const [view, setView] = useState<'map' | 'list'>(() =>
    globalThis.matchMedia?.('(max-width: 639px)').matches ? 'list' : 'map',
  );
  const { rows, points, connections } = positionNodes(nodes);
  function nodeControl(node: MapNode) {
    const props = {
      className: 'campaign-node',
      'data-status': node.status,
      'data-kind': node.kind,
    };
    return worldLinks ? (
      <a {...props} href={`/campaign/${node.id}`}>
        <NodeLabel node={node} />
      </a>
    ) : (
      <button
        {...props}
        type="button"
        aria-pressed={node.id === selectedId}
        onClick={() => onSelect?.(node.id)}
      >
        <NodeLabel node={node} />
      </button>
    );
  }
  return (
    <Card className="campaign-graph">
      <div
        className="campaign-view"
        role="group"
        aria-label="Vue de la campagne"
      >
        <Button aria-pressed={view === 'map'} onClick={() => setView('map')}>
          Carte
        </Button>
        <Button aria-pressed={view === 'list'} onClick={() => setView('list')}>
          Liste
        </Button>
        {!worldLinks && selectedId && (
          <a className="campaign-selection-link" href="#campaign-selection">
            Voir le détail de l’activité
          </a>
        )}
      </div>
      {view === 'map' ? (
        <div
          className="campaign-map-scroll"
          role="region"
          aria-label="Carte planétaire défilante"
          tabIndex={0}
        >
          <div
            className="campaign-map"
            style={{ '--campaign-rows': rows } as CSSProperties}
          >
            <svg
              className="campaign-connections"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {connections.map(({ start, end }) => (
                <line
                  key={`${start.id}:${end.id}`}
                  x1={start.x}
                  y1={start.y}
                  x2={end.x}
                  y2={end.y}
                  data-kind={end.kind}
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </svg>
            {points.map((point) => (
              <div
                key={point.id}
                className="campaign-map-point"
                style={{
                  left: `${point.x}%`,
                  top: `${point.y}%`,
                  width: `${point.span}%`,
                }}
              >
                {nodeControl(point)}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <ul
          className="campaign-list"
          aria-label={worldLinks ? 'Liste des mondes' : 'Liste des activités'}
        >
          {nodes.map((node) => (
            <li key={node.id}>{nodeControl(node)}</li>
          ))}
        </ul>
      )}
      <ul className="campaign-legend" aria-label="Légende">
        {(
          [
            'available',
            'in_progress',
            'completed',
            'mastered',
            'locked',
          ] as const
        ).map((status) => (
          <li key={status} data-status={status}>
            <span aria-hidden="true" />
            {statusLabels[status]}
          </li>
        ))}
      </ul>
    </Card>
  );
}
