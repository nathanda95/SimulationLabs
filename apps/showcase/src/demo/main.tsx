import { LanguageSwitch, local, pageUrl } from '../language';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Medal } from '@simulation-academy/ui';
import { useChartCamera } from '../../../web/src/campaign/use-chart-camera';
import { useReducedMotion } from '../../../web/src/campaign/use-reduced-motion';
import {
  readPreference,
  savePreference,
} from '../../../web/src/settings/local-preferences';
import '@fontsource-variable/inter/wght.css';
import '@fontsource-variable/space-grotesk/wght.css';
import '@simulation-academy/ui/tokens.css';
import aurora from '../../../web/public/visual/planets/world-07-mobile.webp';
import cirrus from '../../../web/public/visual/planets/world-12-mobile.webp';
import '../showcase.css';
import './demo.css';

const Workshop = lazy(() => import('./workshop'));
const progressKey = 'simulationlabs:showcase:beacon:v1';
const worlds = [
  {
    id: 'aube',
    title: local('Aube', 'Dawn'),
    art: aurora,
    x: 27,
    y: 58,
    description: local(
      'Un monde côtier doté d’une station de mesure orbitale.',
      'A coastal world with an orbital monitoring station.',
    ),
  },
  {
    id: 'cirrus',
    title: 'Cirrus',
    art: cirrus,
    x: 73,
    y: 39,
    description: local(
      'Un monde de nuages parcouru par une balise de navigation.',
      'A world of clouds with an orbital navigation beacon.',
    ),
  },
] as const;
type World = (typeof worlds)[number];
const routes = ['galaxie', 'aube', 'cirrus', 'atelier', 'musee'] as const;
type Route = (typeof routes)[number];

function currentRoute(): Route {
  return routes.find((route) => location.hash === '#' + route) ?? 'galaxie';
}

function Demo() {
  const [route, setRoute] = useState(currentRoute);
  const [complete, setComplete] = useState(
    () => readPreference(progressKey) === 'complete',
  );
  const [revision, resetRevision] = useState(0);
  const [destination, setDestination] = useState<World>(worlds[0]);
  const [travel, setTravel] = useState<World>();
  const [message, setMessage] = useState('');
  const [list, setList] = useState(
    () => matchMedia('(max-width: 700px)').matches,
  );
  const heading = useRef<HTMLHeadingElement>(null);
  const flight = useRef<HTMLDialogElement>(null);
  const reduced = useReducedMotion();
  const camera = useChartCamera(reduced);
  const world = worlds.find(({ id }) => id === route);

  useEffect(() => {
    function applyRoute() {
      setRoute(currentRoute());
      setTravel(undefined);
      requestAnimationFrame(() => heading.current?.focus());
    }
    window.addEventListener('hashchange', applyRoute);
    return () => window.removeEventListener('hashchange', applyRoute);
  }, []);

  useEffect(() => {
    if (!travel) return;
    if (reduced) {
      location.hash = travel.id;
      return;
    }
    if (!flight.current?.open) flight.current?.showModal();
    const timer = window.setTimeout(() => {
      location.hash = travel.id;
    }, 1350);
    return () => window.clearTimeout(timer);
  }, [reduced, travel]);

  function reset() {
    savePreference(progressKey, '');
    setComplete(false);
    setTravel(undefined);
    setDestination(worlds[0]);
    setList(matchMedia('(max-width: 700px)').matches);
    camera.reset();
    resetRevision((value) => value + 1);
    setMessage(
      local(
        'Progression de démonstration réinitialisée.',
        'Demo progress reset.',
      ),
    );
    location.hash = 'galaxie';
    requestAnimationFrame(() => heading.current?.focus());
  }

  return (
    <>
      <a
        className="skip"
        href="#demo-content"
        onClick={(event) => {
          event.preventDefault();
          heading.current?.focus();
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
          <a
            href="#musee"
            aria-current={route === 'musee' ? 'page' : undefined}
          >
            {local('Musée', 'Museum')}
          </a>
          <LanguageSwitch page="demo" />
        </nav>
      </header>
      <main className="frame demo-main" id="demo-content">
        <div className="demo-toolbar">
          <p className="eyebrow">
            <span />{' '}
            {local(
              'Démonstration · progression fictive',
              'Demo · fictional progress',
            )}
          </p>
          <button onClick={reset}>
            {local('Réinitialiser la démo', 'Reset the demo')}
          </button>
        </div>
        <p role="status">{message}</p>
        <h1 className="demo-heading" tabIndex={-1} ref={heading}>
          {world
            ? local(`Système ${world.title}`, `${world.title} system`)
            : route === 'atelier'
              ? local('Atelier de la balise', 'Beacon workshop')
              : route === 'musee'
                ? local('Musée de démonstration', 'Demo museum')
                : local('Carte galactique', 'Galaxy map')}
        </h1>
        {route === 'galaxie' && (
          <>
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
              <ul className="world-list" aria-label="Destinations">
                {worlds.map((item) => (
                  <li key={item.id}>
                    <button
                      aria-pressed={destination === item}
                      onClick={() => setDestination(item)}
                    >
                      <img src={item.art} alt="" />
                      {item.title}
                    </button>
                  </li>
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
                    height: `calc(${camera.zoom} * clamp(340px, 48vh, 445px))`,
                  }}
                >
                  <svg
                    viewBox="0 0 1000 600"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path d="M270 348 Q510 155 730 234" />
                  </svg>
                  {worlds.map((item) => (
                    <button
                      key={item.id}
                      className="chart-world"
                      aria-pressed={destination === item}
                      style={{ left: `${item.x}%`, top: `${item.y}%` }}
                      onClick={() => {
                        if (!camera.suppressClick.current) setDestination(item);
                      }}
                    >
                      <img src={item.art} alt="" />
                      {item.title}
                    </button>
                  ))}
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
                <h2>{destination.title}</h2>
                <p>{destination.description}</p>
              </div>
              <button
                className="button"
                onClick={() => {
                  setMessage('');
                  if (reduced) location.hash = destination.id;
                  else setTravel(destination);
                }}
              >
                {local('Voyager vers', 'Travel to')} {destination.title}
              </button>
            </section>
          </>
        )}
        {world && (
          <section
            className="demo-system"
            aria-label={local(
              `Orbite de ${world.title}`,
              `${world.title} orbit`,
            )}
          >
            <div className="demo-orbit" aria-hidden="true" />
            <img src={world.art} className="system-planet" alt="" />
            <a className="station" href="#atelier">
              <span aria-hidden="true">◇</span>{' '}
              {local('Station de la balise', 'Beacon station')}{' '}
              <small>
                {complete
                  ? local('Activité validée', 'Activity validated')
                  : local('Atelier disponible', 'Workshop available')}
              </small>
            </a>
            <a className="back-chart" href="#galaxie">
              {local('← Carte galactique', '← Galaxy map')}
            </a>
          </section>
        )}
        {route === 'atelier' && (
          <Suspense
            fallback={
              <p role="status">
                {local('Chargement de l’atelier…', 'Loading the workshop…')}
              </p>
            }
          >
            <Workshop
              key={revision}
              complete={complete}
              onComplete={() => {
                savePreference(progressKey, 'complete');
                setComplete(true);
                setMessage(
                  local(
                    'Médaille Bronze fictive obtenue.',
                    'Demo Bronze medal earned.',
                  ),
                );
              }}
            />
          </Suspense>
        )}
        {route === 'musee' && (
          <section className="demo-panel museum">
            {complete ? (
              <article>
                <Medal tier="bronze" />
                <h2>{local('Balise orbitale', 'Orbital beacon')}</h2>
                <p>
                  {local(
                    'Observation enregistrée dans cette démo.',
                    'Observation recorded in this demo.',
                  )}
                </p>
                <a href="#atelier">
                  {local('Revoir l’expérience', 'Revisit the experiment')}
                </a>
              </article>
            ) : (
              <p>
                {local(
                  'Aucune pièce pour le moment. Valide la balise orbitale pour l’ajouter ici.',
                  'The museum is empty. Validate the orbital beacon activity to add it here.',
                )}
              </p>
            )}
            <a href="#galaxie">
              {local('← Retour à la galaxie', '← Back to the galaxy')}
            </a>
          </section>
        )}
        {travel && (
          <dialog
            className="flight"
            ref={flight}
            aria-labelledby="flight-title"
            onCancel={() => setTravel(undefined)}
          >
            <img src={travel.art} alt="" />
            <div>
              <h2 id="flight-title">
                {local('En route vers', 'Travelling to')} {travel.title}
              </h2>
              <button
                autoFocus
                onClick={() => {
                  location.hash = travel.id;
                }}
              >
                {local('Passer le voyage', 'Skip travel')}
              </button>
              <button onClick={() => setTravel(undefined)}>
                {local('Annuler', 'Cancel')}
              </button>
            </div>
          </dialog>
        )}
      </main>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<Demo />);
