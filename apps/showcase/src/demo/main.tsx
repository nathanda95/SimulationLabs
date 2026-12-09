import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Medal } from '@simulation-academy/ui';
import {
  chartWorlds,
  chartWidth,
  chartHeight,
  isAccessible,
} from '../../../web/src/campaign/galaxy-model';
import type { ChartPoint } from '../../../web/src/campaign/galaxy-model';
import { Voyage } from '../../../web/src/campaign/voyage';
import type { Trip } from '../../../web/src/campaign/voyage';
import { useChartCamera } from '../../../web/src/campaign/use-chart-camera';
import { useReducedMotion } from '../../../web/src/campaign/use-reduced-motion';
import {
  readPreference,
  savePreference,
} from '../../../web/src/settings/local-preferences';
import '@fontsource-variable/inter/wght.css';
import '@fontsource-variable/space-grotesk/wght.css';
import '@simulation-academy/ui/tokens.css';
import '@simulation-academy/ui/styles.css';
import sky from '../../../web/public/visual/galaxy/survey.webp';
import { LanguageSwitch, local, pageUrl } from '../language';
import {
  worlds,
  worldArt,
  primaryWorld,
  demoStatus,
  unlockWorld,
} from './campaign-data';
import { Orbit } from './orbit';
import { Museum } from './museum';
import '../showcase.css';
import './demo.css';

const Workshop = lazy(() => import('./workshop'));
const progressKey = 'simulationlabs:showcase:wave:v1';
const legacyKey = 'simulationlabs:showcase:beacon:v1';

function currentRoute() {
  const value = location.hash.slice(1);
  if (value === 'aube') return primaryWorld;
  if (value === 'cirrus') return 'world-03';
  return /^(?:world-(?:0[1-9]|1[0-2])|atelier(?:-interferences)?|musee)$/.test(
    value,
  )
    ? value
    : 'galaxie';
}

function Demo() {
  const [route, setRoute] = useState(currentRoute);
  const [complete, setComplete] = useState(
    () => readPreference(progressKey) === 'complete',
  );
  const [selectedId, select] = useState(primaryWorld);
  const [travel, setTravel] = useState<Trip>();
  const [list, setList] = useState(
    () => matchMedia('(max-width: 700px)').matches,
  );
  const [notice, setNotice] = useState('');
  const head = useRef<HTMLHeadingElement>(null);
  const award = useRef<HTMLDialogElement>(null);
  const reduced = useReducedMotion();
  const camera = useChartCamera(reduced);
  const chart = useMemo(() => chartWorlds(worlds(complete)), [complete]);
  const selected = chart.points.find((point) => point.id === selectedId)!;
  const world = chart.points.find((point) => point.id === route);
  const workshop = route.startsWith('atelier');
  const title = world
    ? local(`Système ${world.title}`, `${world.title} system`)
    : workshop
      ? local('Atelier du champ d’ondes', 'Wave field workshop')
      : route === 'musee'
        ? local('Musée de démonstration', 'Demo museum')
        : local('Carte galactique', 'Galaxy map');

  useEffect(() => {
    function apply() {
      setRoute(currentRoute());
      setTravel(undefined);
      requestAnimationFrame(() => head.current?.focus());
    }
    window.addEventListener('hashchange', apply);
    return () => window.removeEventListener('hashchange', apply);
  }, []);

  function startTrip(target: ChartPoint) {
    if (!isAccessible(target.status)) return;
    if (reduced) {
      location.hash = target.id;
      return;
    }
    const transit = chart.routes.find((edge) => edge.end.id === target.id);
    setTravel({
      target,
      first: false,
      transit: transit && { path: transit.path, origin: transit.start },
    });
  }

  function reset() {
    savePreference(progressKey, '');
    savePreference(legacyKey, '');
    setComplete(false);
    select(primaryWorld);
    setTravel(undefined);
    setList(matchMedia('(max-width: 700px)').matches);
    camera.reset();
    setNotice(local('Progression réinitialisée.', 'Progress reset.'));
    location.hash = 'galaxie';
    requestAnimationFrame(() => head.current?.focus());
  }

  function validate() {
    if (complete) return;
    savePreference(progressKey, 'complete');
    setComplete(true);
    setNotice('');
    award.current?.showModal();
  }

  const worldButton = (point: ChartPoint, mapped = false) => (
    <button
      className={mapped ? 'chart-world' : undefined}
      key={point.id}
      aria-pressed={point.id === selectedId}
      data-state={point.status}
      onClick={() => {
        if (!mapped || !camera.suppressClick.current) select(point.id);
      }}
      style={
        mapped
          ? {
              left: `${(point.x / chartWidth) * 100}%`,
              top: `${(point.y / chartHeight) * 100}%`,
            }
          : undefined
      }
    >
      <img src={worldArt(point.id)} alt="" />
      <span>
        {point.title}
        <small>{demoStatus[point.status]}</small>
      </span>
    </button>
  );

  return (
    <>
      <a
        className="skip"
        href="#demo-content"
        onClick={(event) => {
          event.preventDefault();
          head.current?.focus();
        }}
      >
        {local('Aller au contenu', 'Skip to content')}
      </a>
      <header className="site-header frame">
        <a className="brand" href={pageUrl('home')}>
          <span className="brand-mark" aria-hidden="true" />
          Simulation<span>Labs</span>
        </a>
        <nav aria-label={local('Navigation de la démo', 'Demo navigation')}>
          <a
            href="#galaxie"
            aria-current={route === 'galaxie' ? 'page' : undefined}
          >
            {local('Galaxie', 'Galaxy')}
          </a>
          <a href="#atelier" aria-current={workshop ? 'page' : undefined}>
            {local('Simulation', 'Simulation')}
          </a>
          <a
            href="#musee"
            aria-current={route === 'musee' ? 'page' : undefined}
          >
            {local('Musée', 'Museum')}
          </a>
          <LanguageSwitch page="demo" />
        </nav>
      </header>
      <main className="frame demo-main rich-demo" id="demo-content">
        <div className="demo-toolbar">
          <p className="eyebrow">
            <span />
            {local(
              'Démonstration · progression fictive',
              'Demo · fictional progress',
            )}
          </p>
          <button onClick={reset}>
            {local('Réinitialiser la démo', 'Reset the demo')}
          </button>
        </div>
        <p role="status">{notice}</p>
        <h1 className="demo-heading" tabIndex={-1} ref={head}>
          {title}
        </h1>
        {route === 'galaxie' && (
          <>
            <a className="button quick-demo" href="#atelier">
              {local(
                'Tester directement la simulation',
                'Try the simulation directly',
              )}{' '}
              <span aria-hidden="true">→</span>
            </a>
            <div className="demo-actions chart-tools">
              <button onClick={() => setList(false)} aria-pressed={!list}>
                {local('Carte', 'Map')}
              </button>
              <button onClick={() => setList(true)} aria-pressed={list}>
                {local('Liste', 'List')}
              </button>
              {!list && (
                <>
                  <button
                    aria-label={local('Réduire le zoom', 'Zoom out')}
                    disabled={camera.zoom <= 1}
                    onClick={() => camera.adjust(-0.25)}
                  >
                    −
                  </button>
                  <button
                    aria-label={local('Agrandir le zoom', 'Zoom in')}
                    disabled={camera.zoom >= 2.4}
                    onClick={() => camera.adjust(0.25)}
                  >
                    +
                  </button>
                  <button onClick={camera.reset}>
                    {local('Vue globale', 'Reset view')}
                  </button>
                </>
              )}
            </div>
            {list ? (
              <ul
                className="world-list"
                aria-label={local('Destinations', 'Destinations')}
              >
                {chart.points.map((point) => (
                  <li key={point.id}>{worldButton(point)}</li>
                ))}
              </ul>
            ) : (
              <div
                className="demo-viewport"
                ref={camera.viewport}
                tabIndex={0}
                role="region"
                aria-label={local(
                  'Carte galactique défilante',
                  'Scrollable galaxy map',
                )}
                onKeyDown={(event) => {
                  if (event.target === event.currentTarget)
                    camera.keyDown(event);
                }}
                onPointerDown={camera.pointerDown}
                onPointerMove={camera.pointerMove}
                onPointerUp={camera.stopDrag}
                onPointerCancel={camera.stopDrag}
              >
                <div
                  className="demo-scene"
                  ref={camera.scene}
                  style={{
                    width: `${camera.zoom * 100}%`,
                    height: `calc(${camera.zoom} * clamp(380px, 57vh, 515px))`,
                  }}
                >
                  <svg
                    className="rich-routes"
                    viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    {chart.routes.map((edge) => (
                      <path
                        key={edge.start.id + edge.end.id}
                        d={edge.path}
                        data-state={edge.status}
                        vectorEffect="non-scaling-stroke"
                      />
                    ))}
                  </svg>
                  {chart.points.map((point) => worldButton(point, true))}
                </div>
              </div>
            )}
            <section
              className="demo-panel destination"
              aria-label={local(
                'Destination sélectionnée',
                'Selected destination',
              )}
            >
              <div>
                <h2>{selected.title}</h2>
                <p>
                  {selected.id === primaryWorld
                    ? local(
                        'Système de démonstration complet',
                        'Complete demo system',
                      )
                    : demoStatus[selected.status]}
                </p>
              </div>
              <button
                className="button"
                disabled={!isAccessible(selected.status)}
                onClick={() => startTrip(selected)}
              >
                {local('Voyager vers', 'Travel to')} {selected.title}
              </button>
            </section>
          </>
        )}
        {world &&
          (isAccessible(world.status) ? (
            <Orbit key={world.id} world={world} complete={complete} />
          ) : (
            <section className="demo-panel">
              <p>
                {local(
                  'Cette destination est verrouillée.',
                  'This destination is locked.',
                )}
              </p>
              <a href="#galaxie">
                {local('Retour à la galaxie', 'Back to the galaxy')}
              </a>
            </section>
          ))}
        {workshop && (
          <Suspense
            fallback={
              <p role="status">
                {local('Chargement de l’atelier…', 'Loading the workshop…')}
              </p>
            }
          >
            <Workshop
              key={route}
              complete={complete}
              onComplete={validate}
              interference={route === 'atelier-interferences'}
            />
          </Suspense>
        )}
        {route === 'musee' && <Museum complete={complete} />}
        {travel && (
          <Voyage
            trip={travel}
            destination={'#' + travel.target.id}
            onCancel={() => setTravel(undefined)}
            background={sky}
            planet={(node) => (
              <img
                src={worldArt(node.id)}
                className="demo-flight-planet"
                alt=""
              />
            )}
            labels={{
              discovery: local('Première découverte', 'First discovery'),
              travel: local('Voyage interplanétaire', 'Interplanetary travel'),
              departure: local('Départ depuis', 'Departing from'),
              skip: local('Passer la transition', 'Skip travel'),
              cancel: local('Annuler le voyage', 'Cancel travel'),
            }}
          />
        )}
        <dialog
          className="sa-reward demo-award"
          ref={award}
          aria-labelledby="award-title"
        >
          <Medal tier="bronze" />
          <h2 id="award-title">
            {local('Expérience validée', 'Experiment validated')}
          </h2>
          <p>+100 XP · {local('Écho débloqué', 'Echo unlocked')}</p>
          <form method="dialog">
            <button>{local('Continuer', 'Continue')}</button>
          </form>
        </dialog>
        {complete && (
          <p className="demo-progress">
            {local('Progression fictive', 'Fictional progress')} · 100 XP
          </p>
        )}
        {complete && route === 'galaxie' && (
          <a href={'#' + unlockWorld}>
            {local(
              'Voir Écho, destination débloquée',
              'See Echo, the unlocked destination',
            )}
          </a>
        )}
      </main>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<Demo />);
