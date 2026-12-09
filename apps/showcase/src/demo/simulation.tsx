import { useEffect, useRef, useState } from 'react';
import { orbitCoordinates } from '@simulation-academy/simulation-sdk';
import beacon from './orbital-beacon-1.0.0.wasm?no-inline&url';

type Advance = (phase: number, seconds: number, frequency: number) => number;

export function Simulation({ onObserved }: { onObserved: () => void }) {
  const [engine, setEngine] = useState<Advance>();
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle');
  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState(0);
  const [radius, setRadius] = useState(58);
  const [frequency, setFrequency] = useState(0.35);
  const loading = useRef<AbortController | null>(null);
  useEffect(() => () => loading.current?.abort(), []);

  useEffect(() => {
    if (!running || !engine) return;
    let previous: number | undefined;
    let frame = 0;
    function tick(now: number) {
      const elapsed =
        previous === undefined ? 0 : Math.min((now - previous) / 1000, 0.1);
      previous = now;
      if (!document.hidden)
        setPhase((value) => engine!(value, elapsed, frequency) % 1);
      frame = requestAnimationFrame(tick);
    }
    function visibility() {
      if (document.hidden) setRunning(false);
    }
    frame = requestAnimationFrame(tick);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [engine, frequency, running]);

  async function load() {
    loading.current?.abort();
    const controller = new AbortController();
    loading.current = controller;
    setState('loading');
    try {
      const response = await fetch(beacon, {
        signal: controller.signal,
        credentials: 'omit',
      });
      if (!response.ok) throw new Error('WASM indisponible');
      const { instance } = await WebAssembly.instantiate(
        await response.arrayBuffer(),
      );
      const advance = instance.exports.advance;
      if (typeof advance !== 'function' || advance(0, 0.5, 0.5) !== 0.25)
        throw new Error('Contrat de simulation invalide');
      if (controller.signal.aborted) return;
      setEngine(() => advance as Advance);
      setState('idle');
    } catch {
      if (!controller.signal.aborted) setState('error');
    }
  }

  const { x, y } = orbitCoordinates(phase, radius);
  return (
    <section
      className="demo-panel simulation"
      aria-labelledby="simulation-title"
    >
      <h2 id="simulation-title">Balise orbitale</h2>
      <svg
        viewBox="-110 -70 220 140"
        role="img"
        aria-label="Schéma de la balise en orbite"
      >
        <ellipse
          rx={radius}
          ry={0.55 * radius}
          fill="none"
          stroke="#7199c1"
          strokeDasharray="2 3"
        />
        <circle r="13" fill="#657eb2" />
        <circle cx={x} cy={y} r="4" fill="#a5f5ff" />
      </svg>
      <p role="status">
        {state === 'loading'
          ? 'Chargement du moteur…'
          : state === 'error'
            ? 'Simulation indisponible. Le cours reste accessible.'
            : engine
              ? 'Moteur WebAssembly chargé'
              : 'Moteur WebAssembly · 1.0.0'}
      </p>
      {!engine ? (
        <button disabled={state === 'loading'} onClick={() => void load()}>
          {state === 'error' ? 'Réessayer' : 'Charger la simulation'}
        </button>
      ) : (
        <>
          <div className="demo-actions">
            <button
              onClick={() => {
                setRunning(!running);
                if (!running) onObserved();
              }}
            >
              {running ? 'Pause' : 'Démarrer'}
            </button>
            <button
              onClick={() => {
                setPhase((value) => engine(value, 0.1, frequency) % 1);
                onObserved();
              }}
            >
              Avancer d’un pas
            </button>
            <button
              onClick={() => {
                setRunning(false);
                setPhase(0);
                setRadius(58);
                setFrequency(0.35);
              }}
            >
              Réinitialiser la simulation
            </button>
          </div>
          <label>
            Rayon · {radius}
            <input
              type="range"
              min="25"
              max="90"
              value={radius}
              onChange={(event) => setRadius(event.currentTarget.valueAsNumber)}
            />
          </label>
          <label>
            Fréquence · {frequency.toFixed(2)} cycle/s
            <input
              type="range"
              min="0.05"
              max="1"
              step="0.05"
              value={frequency}
              onChange={(event) =>
                setFrequency(event.currentTarget.valueAsNumber)
              }
            />
          </label>
        </>
      )}
    </section>
  );
}
