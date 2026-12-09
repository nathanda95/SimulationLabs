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
    title: 'Aube',
    art: aurora,
    x: 27,
    y: 58,
    description: 'Un monde côtier doté d’une station de mesure orbitale.',
  },
  {
    id: 'cirrus',
    title: 'Cirrus',
    art: cirrus,
    x: 73,
    y: 39,
    description: 'Un monde de nuages parcouru par une balise de navigation.',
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
    setMessage('Progression de démonstration réinitialisée.');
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
        Aller au contenu
      </a>
      <header className="site-header frame">
        <a className="brand" href="/">
          <span className="brand-mark" aria-hidden="true" />
          Simulation<span>Labs</span>
        </a>
        <nav aria-label="Navigation de la démo">
          <a
            href="#galaxie"
            aria-current={route === 'galaxie' ? 'page' : undefined}
          >
            Galaxie
          </a>
          <a
            href="#musee"
            aria-current={route === 'musee' ? 'page' : undefined}
          >
            Musée
          </a>
        </nav>
      </header>
      <main className="frame demo-main" id="demo-content">
        <div className="demo-toolbar">
          <p className="eyebrow">
            <span /> Démonstration · progression fictive
          </p>
          <button onClick={reset}>Réinitialiser la démo</button>
        </div>
        <p role="status">{message}</p>
        <h1 className="demo-heading" tabIndex={-1} ref={heading}>
          {world
            ? `Système ${world.title}`
            : route === 'atelier'
              ? 'Atelier de la balise'
              : route === 'musee'
                ? 'Musée de démonstration'
                : 'Carte galactique'}
        </h1>
        {route === 'galaxie' && (
          <>
            <div className="demo-actions chart-tools">
              <button onClick={() => setList(false)} aria-pressed={!list}>
                Carte
              </button>
              <button onClick={() => setList(true)} aria-pressed={list}>
                Liste
              </button>
              {!list && (
                <>
                  <button
                    aria-label="Réduire le zoom"
                    disabled={camera.zoom <= 1}
                    onClick={() => camera.adjust(-0.25)}
                  >
                    −
                  </button>
                  <button
                    aria-label="Agrandir le zoom"
                    disabled={camera.zoom >= 2.4}
                    onClick={() => camera.adjust(0.25)}
                  >
                    +
                  </button>
                  <button onClick={camera.reset}>Vue globale</button>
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
                aria-label="Carte galactique défilante"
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
              aria-label="Destination sélectionnée"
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
                Voyager vers {destination.title}
              </button>
            </section>
          </>
        )}
        {world && (
          <section
            className="demo-system"
            aria-label={`Orbite de ${world.title}`}
          >
            <div className="demo-orbit" aria-hidden="true" />
            <img src={world.art} className="system-planet" alt="" />
            <a className="station" href="#atelier">
              <span aria-hidden="true">◇</span> Station de la balise{' '}
              <small>
                {complete ? 'Activité validée' : 'Atelier disponible'}
              </small>
            </a>
            <a className="back-chart" href="#galaxie">
              ← Carte galactique
            </a>
          </section>
        )}
        {route === 'atelier' && (
          <Suspense fallback={<p role="status">Chargement de l’atelier…</p>}>
            <Workshop
              key={revision}
              complete={complete}
              onComplete={() => {
                savePreference(progressKey, 'complete');
                setComplete(true);
                setMessage('Médaille Bronze fictive obtenue.');
              }}
            />
          </Suspense>
        )}
        {route === 'musee' && (
          <section className="demo-panel museum">
            {complete ? (
              <article>
                <Medal tier="bronze" />
                <h2>Balise orbitale</h2>
                <p>Observation enregistrée dans cette démo.</p>
                <a href="#atelier">Revoir l’expérience</a>
              </article>
            ) : (
              <p>
                Aucune pièce pour le moment. Valide la balise orbitale pour
                l’ajouter ici.
              </p>
            )}
            <a href="#galaxie">← Retour à la galaxie</a>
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
              <h2 id="flight-title">En route vers {travel.title}</h2>
              <button
                autoFocus
                onClick={() => {
                  location.hash = travel.id;
                }}
              >
                Passer le voyage
              </button>
              <button onClick={() => setTravel(undefined)}>Annuler</button>
            </div>
          </dialog>
        )}
      </main>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<Demo />);
