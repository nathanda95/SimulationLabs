import { useState } from 'react';
import {
  planetarySystem,
  systemWidth,
  systemHeight,
} from '../../../web/src/campaign/system-model';
import { StationInstrument } from '../../../web/src/campaign/station-instrument';
import { BossArtwork } from '../../../web/src/campaign/boss-presentation';
import { QuestObject } from '../../../web/src/campaign/quest-art';
import type { MapNode } from '../../../web/src/campaign/model';
import {
  activityNodes,
  demoStatus,
  primaryWorld,
  worldArt,
} from './campaign-data';
import { local } from '../language';

export function Orbit({
  world,
  complete,
}: {
  world: MapNode;
  complete: boolean;
}) {
  const [selectedId, select] = useState('exp-008');
  const main = world.id === primaryWorld;
  const { points, routes } = planetarySystem(
    world.id,
    main ? activityNodes(complete) : [],
  );
  const selected = points.find((node) => node.id === selectedId);
  return (
    <>
      <section
        className="demo-system rich-system"
        aria-label={local(`Orbite de ${world.title}`, `${world.title} orbit`)}
      >
        <div className="demo-orbit" aria-hidden="true" />
        <img src={worldArt(world.id)} className="system-planet" alt="" />
        {main && (
          <>
            <svg
              className="rich-routes"
              viewBox={`0 0 ${systemWidth} ${systemHeight}`}
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {routes.map(({ start, end, path, status }) => (
                <path
                  key={start.id + end.id}
                  d={path}
                  data-state={status}
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </svg>
            {points.map((node) => (
              <button
                type="button"
                className="chart-world orbit-node"
                key={node.id}
                style={{
                  left: `${(node.x / systemWidth) * 100}%`,
                  top: `${(node.y / systemHeight) * 100}%`,
                }}
                aria-pressed={node.id === selectedId}
                onClick={() => select(node.id)}
              >
                {node.kind === 'experience' ? (
                  <StationInstrument id={node.id} />
                ) : node.kind === 'boss' ? (
                  <BossArtwork id={node.id} />
                ) : (
                  <QuestObject id={node.id} status={node.status} />
                )}
                <span>{node.title}</span>
                <small>{demoStatus[node.status]}</small>
              </button>
            ))}
          </>
        )}
      </section>
      {main ? (
        <section
          className="demo-panel destination"
          aria-label={local('Activités du système', 'System activities')}
        >
          <div className="demo-actions orbit-list">
            {points.map((node) => (
              <button
                type="button"
                key={node.id}
                aria-pressed={node.id === selectedId}
                onClick={() => select(node.id)}
              >
                {node.title} · {demoStatus[node.status]}
              </button>
            ))}
          </div>
          {selected && (
            <div>
              <h2>{selected.title}</h2>
              <p>
                {selected.kind === 'boss'
                  ? local('Boss', 'Boss')
                  : selected.kind === 'quest'
                    ? local('Quête facultative', 'Optional quest')
                    : local('Expérience', 'Experiment')}{' '}
                · {demoStatus[selected.status]}
              </p>
              {selected.id === 'exp-008' && (
                <a className="button" href="#atelier">
                  {local('Ouvrir l’atelier', 'Open the workshop')}
                </a>
              )}
            </div>
          )}
        </section>
      ) : (
        <p>
          {local(
            'Le système Nacre accueille les activités de démonstration.',
            'The Nacre system hosts the demo activities.',
          )}
        </p>
      )}
      <p className="demo-return">
        <a href="#galaxie">{local('← Carte galactique', '← Galaxy map')}</a>
      </p>
    </>
  );
}
