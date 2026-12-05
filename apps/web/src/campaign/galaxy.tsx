import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Badge, Button } from '@simulation-academy/ui';
import { statusLabels } from './model';
import type { MapNode } from './model';
import {
  chartHeight,
  chartWidth,
  chartWorlds,
  isAccessible,
} from './galaxy-model';
import type { ChartPoint } from './galaxy-model';
import {
  readPreference,
  savePreference,
  useDiscoveries,
} from './galaxy-preferences';
import { useChartCamera } from './use-chart-camera';
import { Planet } from './planet';
import './galaxy.css';

type WorldNode = MapNode & { summary: string };
type Trip = {
  target: ChartPoint;
  first: boolean;
  transit?: { path: string; origin: ChartPoint };
};
const cinemaKey = 'simulation-academy:galaxy:cinema';
const worldLink = (id: string) => `/campaign/${id}`;
const reducedQuery = '(prefers-reduced-motion: reduce)';

function useReducedMotion() {
  const [reduced, setReduced] = useState(
    () => globalThis.matchMedia?.(reducedQuery)?.matches ?? false,
  );
  useEffect(() => {
    const preference = globalThis.matchMedia?.(reducedQuery);
    if (!preference?.addEventListener) return;
    const update = () => setReduced(preference.matches);
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);
  return reduced;
}

function WorldLabel({ node }: { node: MapNode }) {
  return (
    <>
      <Planet worldId={node.id} status={node.status} />
      <span>{node.title}</span>
      <small>{statusLabels[node.status]}</small>
    </>
  );
}

function Voyage({ trip, onCancel }: { trip: Trip; onCancel: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef(onCancel);
  useEffect(() => {
    cancel.current = onCancel;
  }, [onCancel]);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    const length = trip.first ? 4500 : 2400;
    const timer = window.setTimeout(
      () => location.assign(worldLink(trip.target.id)),
      length,
    );
    const stop = () => {
      window.clearTimeout(timer);
      cancel.current();
    };
    const onVisibility = () => {
      if (document.hidden) stop();
    };
    window.addEventListener('pagehide', stop);
    window.addEventListener('popstate', stop);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pagehide', stop);
      window.removeEventListener('popstate', stop);
      document.removeEventListener('visibilitychange', onVisibility);
      element?.close();
    };
  }, [trip]);

  const origin = trip.transit?.origin;
  const courseView = origin
    ? [
        Math.min(origin.x, trip.target.x) - 78,
        Math.min(origin.y, trip.target.y) - 64,
        Math.abs(origin.x - trip.target.x) + 156,
        Math.abs(origin.y - trip.target.y) + 128,
      ].join(' ')
    : undefined;

  return (
    <dialog
      className="galaxy-voyage"
      ref={dialog}
      aria-labelledby="voyage-title"
      data-first={trip.first}
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
    >
      <div className="galaxy-flight-scene" aria-hidden="true">
        {trip.transit && (
          <svg
            className="galaxy-flight-course"
            viewBox={courseView}
            aria-hidden="true"
          >
            <path d={trip.transit.path} />
            <g>
              <path
                className="galaxy-flight-sonde"
                d="M 0 -12 7 -2 6 8 0 5 -6 8 -7 -2 Z M -15 1 -7 0 M 7 0 15 1"
              />
              <animateMotion
                path={trip.transit.path}
                dur={trip.first ? '3.2s' : '1.65s'}
                rotate="auto"
                fill="freeze"
              />
            </g>
          </svg>
        )}
        {origin && (
          <div className="galaxy-flight-departure">
            <Planet worldId={origin.id} status={origin.status} />
          </div>
        )}
        <div className="galaxy-flight-arrival">
          <Planet worldId={trip.target.id} status={trip.target.status} detail />
        </div>
        <div className="galaxy-flight-path" />
        {!trip.transit && <span className="galaxy-probe">◇</span>}
      </div>
      <div className="galaxy-flight-content">
        <span className="sa-eyebrow">
          {trip.first ? 'Première découverte' : 'Voyage interplanétaire'}
        </span>
        <h2 id="voyage-title">{trip.target.title}</h2>
        {trip.transit && <p>Départ depuis {trip.transit.origin.title}</p>}
        <div className="galaxy-actions">
          <a className="galaxy-primary" href={worldLink(trip.target.id)}>
            Passer la transition
          </a>
          <Button onClick={onCancel}>Annuler le voyage</Button>
        </div>
      </div>
    </dialog>
  );
}

export function Galaxy({
  nodes,
  signedIn,
  scope,
}: {
  nodes: readonly WorldNode[];
  signedIn: boolean;
  scope: string;
}) {
  const chart = useMemo(() => chartWorlds(nodes), [nodes]);
  const [view, setView] = useState<'map' | 'list'>(() =>
    globalThis.matchMedia?.('(max-width: 639px)')?.matches ? 'list' : 'map',
  );
  const [selectedId, setSelectedId] = useState(
    () => new URLSearchParams(location.search).get('destination') ?? undefined,
  );
  const [cinema, setCinema] = useState(
    () => readPreference(cinemaKey) !== 'off',
  );
  const [trip, setTrip] = useState<Trip>();
  const reduced = useReducedMotion();
  const camera = useChartCamera(reduced);
  const map = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = map.current;
    if (!element || !window.IntersectionObserver) return;
    let visible = false;
    const sync = () =>
      element.toggleAttribute('data-alive', visible && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false;
      sync();
    });
    observer.observe(element);
    document.addEventListener('visibilitychange', sync);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
      element.removeAttribute('data-alive');
    };
  }, [view]);
  const [account, setAccount] = useState<string | null>(null);
  useEffect(() => {
    if (!signedIn) return;
    const controller = new AbortController();
    fetch('/api/me', { signal: controller.signal })
      .then(async (response) =>
        response.ok ? (response.json() as Promise<{ id?: string }>) : null,
      )
      .then((user) => {
        if (!controller.signal.aborted && typeof user?.id === 'string')
          setAccount(user.id);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [signedIn]);
  const { survey, acknowledge } = useDiscoveries(
    nodes,
    signedIn ? account : null,
    scope,
  );
  const discovered = chart.points.find((point) =>
    survey?.pending.includes(point.id),
  );
  const selected =
    chart.points.find(({ id }) => id === selectedId) ??
    discovered ??
    chart.points.find(
      ({ status }) => status === 'in_progress' || status === 'available',
    ) ??
    chart.points[0];
  const info = nodes.find(({ id }) => id === selected?.id);
  const activator = useRef<HTMLElement>(null);

  function cancel() {
    setTrip(undefined);
    requestAnimationFrame(() => {
      if (activator.current?.isConnected) activator.current.focus();
      else document.getElementById('galaxy-destination')?.focus();
    });
  }

  useEffect(() => {
    if (!reduced || !trip) return;
    location.assign(worldLink(trip.target.id));
  }, [reduced, trip]);

  function travel(target: ChartPoint, first: boolean, source: HTMLElement) {
    if (!isAccessible(target.status)) return;
    acknowledge(target.id);
    if (!cinema || reduced) {
      location.assign(worldLink(target.id));
      return;
    }
    activator.current = source;
    const route = chart.routes.find(
      ({ start, end }) => end.id === target.id && isAccessible(start.status),
    );
    setTrip({
      target,
      first,
      transit: route ? { path: route.path, origin: route.start } : undefined,
    });
  }

  function destinationControl(node: ChartPoint) {
    const props = {
      className: 'galaxy-node',
      'data-selected': selected?.id === node.id,
      onFocus: () => setSelectedId(node.id),
    };
    if (!isAccessible(node.status)) {
      return (
        <button {...props} type="button" onClick={() => setSelectedId(node.id)}>
          <WorldLabel node={node} />
        </button>
      );
    }
    return (
      <a
        {...props}
        href={worldLink(node.id)}
        onClick={(event) => {
          if (
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey
          )
            return;
          event.preventDefault();
          travel(
            node,
            Boolean(survey?.pending.includes(node.id)),
            event.currentTarget,
          );
        }}
      >
        <WorldLabel node={node} />
      </a>
    );
  }

  if (!chart.points.length) return <p>Aucun monde dans cette campagne.</p>;

  return (
    <section className="galaxy" aria-label="Exploration galactique">
      <div className="galaxy-toolbar">
        <div
          className="galaxy-actions"
          role="group"
          aria-label="Vue de la campagne"
        >
          <Button aria-pressed={view === 'map'} onClick={() => setView('map')}>
            Carte
          </Button>
          <Button
            aria-pressed={view === 'list'}
            onClick={() => setView('list')}
          >
            Liste
          </Button>
        </div>
        {view === 'map' && (
          <div
            className="galaxy-actions"
            role="group"
            aria-label="Caméra galactique"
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
            <Button onClick={camera.reset}>Vue globale</Button>
          </div>
        )}
      </div>
      {discovered && (
        <aside className="galaxy-discovery">
          <div role="status">
            <span className="sa-eyebrow">Nouvelle destination</span>
            <strong>{discovered.title}</strong>
          </div>
          <Button
            variant="primary"
            onClick={(event) => travel(discovered, true, event.currentTarget)}
          >
            Découvrir la destination
          </Button>
          <Button onClick={() => acknowledge(discovered.id)}>Plus tard</Button>
        </aside>
      )}
      {view === 'map' ? (
        <div className="galaxy-map" ref={map}>
          <div className="galaxy-depth" aria-hidden="true" />
          <div
            className="galaxy-viewport"
            ref={camera.viewport}
            role="region"
            aria-label="Carte galactique défilante"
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
            onScroll={(event) => {
              const view = event.currentTarget;
              if (reduced) return;
              view.parentElement?.style.setProperty(
                '--dust-x',
                `${view.scrollLeft * -0.084}px`,
              );
              view.parentElement?.style.setProperty(
                '--dust-y',
                `${view.scrollTop * -0.1}px`,
              );
            }}
          >
            <div
              ref={camera.scene}
              className="galaxy-chart"
              style={
                {
                  width: `max(${camera.zoom * 100}%, ${camera.zoom * 43}rem)`,
                  height: `${camera.zoom * 100}%`,
                  '--zoom-growth': `${(camera.zoom - 1) * 1.45}rem`,
                } as CSSProperties
              }
            >
              <svg
                className="galaxy-routes"
                viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                {chart.routes.map(({ start, end, path, status }) => (
                  <g
                    key={`${start.id}:${end.id}`}
                    data-route={status}
                    data-target={end.id}
                    data-highlight={
                      selected?.id === end.id || discovered?.id === end.id
                    }
                  >
                    <path
                      className="galaxy-route-halo"
                      d={path}
                      vectorEffect="non-scaling-stroke"
                    />
                    <path
                      className="galaxy-route-core"
                      d={path}
                      vectorEffect="non-scaling-stroke"
                    />
                    {status !== 'locked' && (
                      <path
                        className="galaxy-route-signal"
                        d={path}
                        vectorEffect="non-scaling-stroke"
                      />
                    )}
                  </g>
                ))}
              </svg>
              {chart.points.map((node) => (
                <div
                  className="galaxy-point"
                  key={node.id}
                  style={{
                    left: `${(node.x / chartWidth) * 100}%`,
                    top: `${(node.y / chartHeight) * 100}%`,
                  }}
                >
                  {destinationControl(node)}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <ul className="galaxy-list" aria-label="Liste des mondes">
          {chart.points.map((node) => (
            <li key={node.id}>{destinationControl(node)}</li>
          ))}
        </ul>
      )}
      {selected && info && (
        <div className="galaxy-console">
          <div>
            <label htmlFor="galaxy-destination">Destination</label>
            <select
              id="galaxy-destination"
              value={selected.id}
              onChange={(event) => setSelectedId(event.target.value)}
            >
              {chart.points.map(({ id, title }) => (
                <option value={id} key={id}>
                  {title}
                </option>
              ))}
            </select>
          </div>
          <div className="galaxy-brief">
            <Badge
              tone={isAccessible(selected.status) ? 'discovery' : 'locked'}
            >
              {statusLabels[selected.status]}
            </Badge>
            <p>{info.summary}</p>
          </div>
          <div className="galaxy-actions">
            {view === 'map' && (
              <Button onClick={() => camera.focus(selected.x, selected.y)}>
                Centrer la destination
              </Button>
            )}
            {isAccessible(selected.status) ? (
              <>
                <a
                  className="galaxy-primary"
                  href={worldLink(selected.id)}
                  onClick={() => acknowledge(selected.id)}
                >
                  Ouvrir en orbite
                </a>
                <Button
                  onClick={(event) =>
                    travel(
                      selected,
                      Boolean(survey?.pending.includes(selected.id)),
                      event.currentTarget,
                    )
                  }
                >
                  Voyager
                </Button>
              </>
            ) : (
              <span role="status">
                {selected.status === 'locked'
                  ? 'Termine les prérequis pour accéder à ce monde.'
                  : 'Connecte-toi pour vérifier les accès.'}
              </span>
            )}
            {isAccessible(selected.status) &&
              survey?.discovered.includes(selected.id) &&
              !survey.pending.includes(selected.id) && (
                <Button
                  onClick={(event) =>
                    travel(selected, true, event.currentTarget)
                  }
                >
                  Revoir la découverte
                </Button>
              )}
          </div>
          <label className="galaxy-cinema">
            <input
              type="checkbox"
              checked={cinema}
              onChange={(event) => {
                setCinema(event.target.checked);
                savePreference(cinemaKey, event.target.checked ? 'on' : 'off');
              }}
            />
            Cinématiques
          </label>
        </div>
      )}
      {trip && <Voyage trip={trip} onCancel={cancel} />}
    </section>
  );
}
