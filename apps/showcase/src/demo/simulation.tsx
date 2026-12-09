import { useEffect, useRef, useState } from 'react';
import { local } from '../language';
import waveModule from './wave-field-1.0.0.wasm?no-inline&url';

type Advance = (
  north: number,
  south: number,
  east: number,
  west: number,
  previous: number,
  damping: number,
) => number;
const width = 144;
const height = 88;
const createGrid = () => new Float32Array(width * height);

function impulse(field: Float32Array, x: number, y: number, power: number) {
  for (let dy = -3; dy <= 3; dy++)
    for (let dx = -3; dx <= 3; dx++) {
      const index = (y + dy) * width + x + dx;
      field[index] = field[index]! + power * Math.exp(-(dx * dx + dy * dy) / 5);
    }
}

export function Simulation({
  onObserved,
  interference,
}: {
  onObserved: () => void;
  interference: boolean;
}) {
  const [engine, setEngine] = useState<Advance>();
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [running, setRunning] = useState(false);
  const [sources, setSources] = useState(interference ? 2 : 1);
  const [damping, setDamping] = useState(interference ? 0.985 : 0.96);
  const [power, setPower] = useState(1.6);
  const canvas = useRef<HTMLCanvasElement>(null);
  const controller = useRef<AbortController>(undefined);
  const field = useRef({
    current: createGrid(),
    previous: createGrid(),
    frame: 0,
  });
  const image = useRef<ImageData>(undefined);

  function render() {
    const context = canvas.current?.getContext('2d');
    if (!context) return;
    const pixels = (image.current ??= context.createImageData(width, height));
    const { current } = field.current;
    for (let i = 0; i < current.length; i++) {
      const value = current[i]!;
      const glow = Math.min(1, Math.abs(value) * 1.65);
      const grid =
        (i % width) % 12 === 0 || Math.floor(i / width) % 12 === 0 ? 8 : 0;
      const offset = i * 4;
      pixels.data[offset] = 8 + grid + glow * (value < 0 ? 152 : 42);
      pixels.data[offset + 1] = 17 + grid + glow * (value < 0 ? 70 : 215);
      pixels.data[offset + 2] = 32 + grid + glow * 220;
      pixels.data[offset + 3] = 255;
    }
    context.putImageData(pixels, 0, 0);
  }

  function tick(
    advance: Advance,
    activeSources: number,
    decay: number,
    strength: number,
  ) {
    const grid = field.current;
    if (grid.frame % 28 === 0) {
      impulse(grid.current, activeSources === 2 ? 49 : 72, 44, strength);
      if (activeSources === 2) impulse(grid.current, 95, 44, strength);
    }
    grid.frame++;
    const { current, previous } = grid;
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const i = y * width + x;
        previous[i] = advance(
          current[i - width]!,
          current[i + width]!,
          current[i + 1]!,
          current[i - 1]!,
          previous[i]!,
          decay,
        );
      }
    }
    grid.previous = current;
    grid.current = previous;
    render();
  }

  useEffect(() => {
    render();
    return () => controller.current?.abort();
  }, []);

  useEffect(() => {
    if (!running || !engine) return;
    const timer = window.setInterval(
      () => tick(engine, sources, damping, power),
      1000 / 30,
    );
    const stopWhenHidden = () => {
      if (document.hidden) setRunning(false);
    };
    document.addEventListener('visibilitychange', stopWhenHidden);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', stopWhenHidden);
    };
  }, [running, engine, sources, damping, power]);

  async function load() {
    controller.current?.abort();
    const request = new AbortController();
    controller.current = request;
    setStatus('loading');
    try {
      const result = await fetch(waveModule, {
        signal: request.signal,
        credentials: 'omit',
      });
      if (!result.ok) throw new Error('WASM');
      const { instance } = await WebAssembly.instantiate(
        await result.arrayBuffer(),
      );
      const advance = instance.exports.advance;
      if (typeof advance !== 'function' || advance(1, 1, 1, 1, 0, 0.5) !== 1)
        throw new Error('WASM');
      if (request.signal.aborted) return;
      setEngine(() => advance as Advance);
      setStatus('idle');
    } catch {
      if (!request.signal.aborted) setStatus('error');
    }
  }

  return (
    <section
      className="demo-panel simulation"
      aria-labelledby="simulation-title"
    >
      <h2 id="simulation-title">{local('Champ d’ondes', 'Wave field')}</h2>
      <canvas
        ref={canvas}
        width={width}
        height={height}
        role="img"
        aria-label={local(
          'Champ d’ondes cyan et violet',
          'Cyan and violet wave field',
        )}
      />
      <p role="status">
        {status === 'loading'
          ? local('Chargement du moteur…', 'Loading engine…')
          : status === 'error'
            ? local(
                'Simulation indisponible. Le cours reste accessible.',
                'Simulation unavailable. You can still read the lesson.',
              )
            : engine
              ? local('Moteur WebAssembly chargé', 'WebAssembly engine loaded')
              : 'WebAssembly · 1.0.0'}
      </p>
      {!engine ? (
        <button disabled={status === 'loading'} onClick={() => void load()}>
          {status === 'error'
            ? local('Réessayer', 'Retry')
            : local('Charger la simulation', 'Load simulation')}
        </button>
      ) : (
        <>
          <div className="demo-actions">
            <button
              onClick={() => {
                if (!running) {
                  tick(engine, sources, damping, power);
                  onObserved();
                }
                setRunning(!running);
              }}
            >
              {running ? 'Pause' : local('Démarrer', 'Start')}
            </button>
            <button
              disabled={running}
              onClick={() => {
                tick(engine, sources, damping, power);
                onObserved();
              }}
            >
              {local('Avancer d’un pas', 'Advance one step')}
            </button>
            <button
              onClick={() => {
                setRunning(false);
                field.current = {
                  current: createGrid(),
                  previous: createGrid(),
                  frame: 0,
                };
                render();
              }}
            >
              {local('Effacer le champ', 'Clear field')}
            </button>
          </div>
          <label>
            {local('Sources', 'Sources')}
            <select
              value={sources}
              onChange={(event) =>
                setSources(Number(event.currentTarget.value))
              }
            >
              <option value={1}>{local('Une émission', 'One emitter')}</option>
              <option value={2}>
                {local('Deux émissions', 'Two emitters')}
              </option>
            </select>
          </label>
          <label>
            {local('Amplitude', 'Amplitude')} · {power.toFixed(1)}
            <input
              type="range"
              min="0.5"
              max="3"
              step="0.1"
              value={power}
              onChange={(event) => setPower(event.currentTarget.valueAsNumber)}
            />
          </label>
          <label>
            {local('Amortissement', 'Damping')} · {damping.toFixed(3)}
            <input
              type="range"
              min="0.9"
              max="0.995"
              step="0.005"
              value={damping}
              onChange={(event) =>
                setDamping(event.currentTarget.valueAsNumber)
              }
            />
          </label>
        </>
      )}
    </section>
  );
}
