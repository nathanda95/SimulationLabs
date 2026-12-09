import { useState } from 'react';
import { Button } from '@simulation-academy/ui';
import { useReducedMotion } from './use-reduced-motion';
import { useChartCamera } from './use-chart-camera';
import { Planet } from './planet';
import { BossArtwork } from './boss-presentation';
import { QuestObject, useQuestSignals } from './quest-art';
import { stationArt } from './station-art';
import { StationInstrument } from './station-instrument';
import { planetarySystem, systemHeight, systemWidth } from './system-model';
import { statusLabels } from './model';
import type { DisplayStatus, MapNode } from './model';
import './system-map.css';

const artRoot = import.meta.env.BASE_URL + 'visual/stations/';
type SystemPoint = ReturnType<typeof planetarySystem>['points'][number];

function Station({
  node,
  signal,
  revealed,
}: {
  node: SystemPoint;
  signal: boolean;
  revealed: boolean;
}) {
  return (
    <span className="system-station" aria-hidden="true">
      <span className="system-station-marker">
        {node.kind === 'boss' ? '⬡' : node.kind === 'quest' ? '◇' : '✦'}
      </span>
      {node.kind === 'boss' && <BossArtwork id={node.id} />}
      {node.kind === 'quest' && (
        <QuestObject
          id={node.id}
          status={node.status}
          signal={signal}
          revealed={revealed}
        />
      )}
      {node.kind === 'experience' && !node.asset && (
        <StationInstrument id={node.id} />
      )}
      {node.asset && (
        <img
          src={artRoot + node.asset + '.webp'}
          width="320"
          height="320"
          alt=""
          decoding="async"
          onError={(event) => {
            event.currentTarget.hidden = true;
          }}
        />
      )}
    </span>
  );
}

export function SystemMap({
  worldId,
  worldStatus,
  nodes,
  selectedId,
  onSelect,
}: {
  worldId: string;
  worldStatus: DisplayStatus;
  nodes: readonly MapNode[];
  selectedId?: string;
  onSelect: (id: string) => void;
}) {
  const [view, setView] = useState<'map' | 'list'>(() =>
    globalThis.matchMedia?.('(max-width: 639px)')?.matches ? 'list' : 'map',
  );
  const [allRoutes, setAllRoutes] = useState(false);
  const reduced = useReducedMotion();
  const camera = useChartCamera(reduced);
  const questSignals = useQuestSignals();
  const orbitalQuests = nodes.filter(({ kind }) => kind === 'quest');
  const displayedQuests = orbitalQuests.slice(0, 6);
  const orbitalNodes =
    view === 'map' && orbitalQuests.length > displayedQuests.length
      ? nodes.filter(
          (node) => node.kind !== 'quest' || displayedQuests.includes(node),
        )
      : nodes;
  const { points, routes } = planetarySystem(worldId, orbitalNodes);
  const selected = points.find(({ id }) => id === selectedId);

  function activity(node: SystemPoint) {
    const signal = questSignals.signal(node);
    return (
      <button
        type="button"
        className="system-node"
        data-kind={node.kind}
        data-status={node.status}
        aria-pressed={node.id === selectedId}
        onClick={() => {
          questSignals.selectQuest(node);
          onSelect(node.id);
        }}
      >
        <Station
          node={node}
          signal={signal}
          revealed={questSignals.reveal(node, selectedId)}
        />
        <span className="system-node-title">{node.title}</span>{' '}
        {node.kind === 'experience' && stationArt.has(node.id) && (
          <span className="system-instrument-name">
            {stationArt.get(node.id)?.name}
          </span>
        )}
        <small>
          {node.publicationLabel ?? statusLabels[node.status]}
          {signal && ' · Signal non découvert'}
        </small>
      </button>
    );
  }

  return (
    <section
      className="system-map"
      data-dense={nodes.filter(({ kind }) => kind === 'experience').length > 6}
      aria-label="Système planétaire"
    >
      <span className="quest-reveal-message" role="status">
        {questSignals.announcement(selectedId)}
      </span>
      <div className="galaxy-toolbar">
        <div
          className="galaxy-actions"
          role="group"
          aria-label="Vue des activités"
        >
          <Button aria-pressed={view === 'map'} onClick={() => setView('map')}>
            Carte orbitale
          </Button>
          <Button
            aria-pressed={view === 'list'}
            onClick={() => setView('list')}
          >
            Liste
          </Button>
          {selected && (
            <a className="system-detail-link" href="#campaign-selection">
              Voir le détail de l’activité
            </a>
          )}
        </div>
        {view === 'map' && (
          <div
            className="galaxy-actions"
            role="group"
            aria-label="Caméra orbitale"
          >
            <Button
              aria-label="Réduire le zoom"
              disabled={camera.zoom <= 1}
              onClick={() => camera.adjust(-0.25)}
            >
              −
            </Button>
            <output className="galaxy-zoom" aria-label="Niveau de zoom">
              {Math.round(camera.zoom * 100)} %
            </output>
            <Button
              aria-label="Agrandir le zoom"
              disabled={camera.zoom >= 2.4}
              onClick={() => camera.adjust(0.25)}
            >
              +
            </Button>
            {selected && (
              <Button onClick={() => camera.focus(selected.x, selected.y)}>
                Centrer l’activité
              </Button>
            )}
            <Button onClick={camera.reset}>Vue globale</Button>
          </div>
        )}
      </div>
      {view === 'map' ? (
        <>
          <div
            className="system-viewport galaxy-viewport"
            ref={camera.viewport}
            role="region"
            aria-label="Carte orbitale défilante"
            tabIndex={0}
            onKeyDown={camera.keyDown}
            onPointerDown={camera.pointerDown}
            onPointerMove={camera.pointerMove}
            onPointerUp={camera.stopDrag}
            onPointerCancel={camera.stopDrag}
            onDragStart={(event) => event.preventDefault()}
            onClickCapture={(event) => {
              if (camera.suppressClick.current && event.detail > 0) {
                event.preventDefault();
                event.stopPropagation();
                camera.suppressClick.current = false;
              }
            }}
          >
            <div
              className="system-chart"
              ref={camera.scene}
              style={{
                width: `max(${camera.zoom * 100}%, ${camera.zoom * 47}rem)`,
                height: `${camera.zoom * 100}%`,
              }}
            >
              <div className="system-primary">
                <Planet worldId={worldId} status={worldStatus} detail />
              </div>
              <svg
                className="system-routes"
                viewBox={`0 0 ${systemWidth} ${systemHeight}`}
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                {routes
                  .filter(
                    ({ kind, end }) =>
                      allRoutes || kind === 'main' || end.id === selectedId,
                  )
                  .map(({ start, end, path, kind, status }) => (
                    <g
                      key={`${start.id}:${end.id}`}
                      data-kind={kind}
                      data-state={status}
                      data-target={end.id}
                    >
                      <path
                        className="system-route-halo"
                        d={path}
                        vectorEffect="non-scaling-stroke"
                      />
                      <path
                        className="system-route-core"
                        d={path}
                        vectorEffect="non-scaling-stroke"
                      />
                    </g>
                  ))}
              </svg>
              {points.map((node) => (
                <div
                  className="system-point"
                  key={node.id}
                  style={{
                    left: `${(node.x / systemWidth) * 100}%`,
                    top: `${(node.y / systemHeight) * 100}%`,
                  }}
                >
                  {activity(node)}
                </div>
              ))}
            </div>
          </div>
          {orbitalQuests.length > displayedQuests.length && (
            <p className="system-quest-density">
              La liste donne accès à toutes les quêtes de ce monde.
            </p>
          )}
          <div className="system-key">
            <div aria-label="Légende des trajectoires">
              <span data-key="main">Progression principale</span>
              <span data-key="requirement">Prérequis</span>
              <span data-key="quest">Branche facultative</span>
              <span data-key="boss">Boss</span>
              <span data-key="locked">Verrouillée</span>
              <span data-key="explored">Explorée</span>
            </div>
            <label>
              <input
                type="checkbox"
                checked={allRoutes}
                onChange={(event) => setAllRoutes(event.target.checked)}
              />
              Afficher tous les prérequis
            </label>
          </div>
        </>
      ) : (
        <>
          <div className="system-list-portrait">
            <Planet worldId={worldId} status={worldStatus} detail />
          </div>
          <ul className="system-list" aria-label="Liste des activités">
            {points.map((node) => (
              <li key={node.id}>{activity(node)}</li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
