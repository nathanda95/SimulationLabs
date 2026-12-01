import { useEffect, useRef, useState } from 'react';
import { Button } from '@simulation-academy/ui';
import {
  advanceOrbit,
  initialOrbit,
  orbitCoordinates,
  orbitDefaults,
} from '@simulation-academy/simulation-sdk';
import './orbit-simulation.css';

type CanvasSurface = {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
  width: number;
  height: number;
  ink: string;
};

function renderOrbit(surface: CanvasSurface, phase: number, radius: number) {
  const { context: ctx, canvas, width, height, ink } = surface;
  if (!width || !height) return;
  ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  ctx.clearRect(0, 0, width, height);
  const cx = width / 2;
  const cy = height / 2;
  const scale = Math.min(width, height * 1.65) / 190;
  const point = orbitCoordinates(phase, radius);
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.ellipse(cx, cy, radius * scale, radius * 0.55 * scale, 0, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(cx + point.x * scale, cy - point.y * scale, 5, 0, 2 * Math.PI);
  ctx.fill();
}

const metric = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function OrbitSimulation() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const surfaceRef = useRef<CanvasSurface | null>(null);
  const orbitRef = useRef(initialOrbit);
  const radiusRef = useRef(orbitDefaults.radius);
  const [orbit, setOrbit] = useState(initialOrbit);
  const [parameters, setParameters] = useState(orbitDefaults);
  const [speed, setSpeed] = useState(1);
  const [running, setRunning] = useState(false);
  const [canvasAvailable, setCanvasAvailable] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let context: CanvasRenderingContext2D | null;
    try {
      context = canvas.getContext('2d');
    } catch {
      context = null;
    }
    if (!context) {
      setCanvasAvailable(false);
      return;
    }
    const surface = {
      canvas,
      context,
      width: 0,
      height: 0,
      ink: getComputedStyle(canvas).getPropertyValue('--sa-primary').trim(),
    };
    surfaceRef.current = surface;

    function resize() {
      const { width, height } = surface.canvas.getBoundingClientRect();
      surface.width = width;
      surface.height = height;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      surface.canvas.width = Math.round(width * ratio);
      surface.canvas.height = Math.round(height * ratio);
      renderOrbit(surface, orbitRef.current.phase, radiusRef.current);
    }
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      surfaceRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!running) return;
    let frame: number | undefined;
    let previous: number | undefined;

    function stop() {
      if (frame !== undefined) cancelAnimationFrame(frame);
      frame = undefined;
      previous = undefined;
    }

    function tick(now: number) {
      if (previous !== undefined) {
        const step = Math.min((now - previous) / 1000, 0.05) * speed;
        orbitRef.current = advanceOrbit(
          orbitRef.current,
          step,
          parameters.frequency,
        );
        setOrbit(orbitRef.current);
      }
      previous = now;
      frame = requestAnimationFrame(tick);
    }

    function syncVisibility() {
      stop();
      if (!document.hidden) frame = requestAnimationFrame(tick);
    }

    syncVisibility();
    document.addEventListener('visibilitychange', syncVisibility);
    return () => {
      document.removeEventListener('visibilitychange', syncVisibility);
      stop();
    };
  }, [running, speed, parameters.frequency]);

  useEffect(() => {
    radiusRef.current = parameters.radius;
    if (surfaceRef.current)
      renderOrbit(surfaceRef.current, orbit.phase, parameters.radius);
  }, [orbit.phase, parameters.radius]);

  const position = orbitCoordinates(orbit.phase, parameters.radius);
  return (
    <section className="orbit-demo" aria-label="Démonstration technique Canvas">
      <div className="workshop-viewport">
        {canvasAvailable ? (
          <canvas ref={canvasRef} aria-hidden="true" />
        ) : (
          <p>Canvas indisponible. Les mesures restent accessibles.</p>
        )}
        <span>Démo technique</span>
      </div>
      <div className="orbit-toolbar">
        <Button variant="primary" onClick={() => setRunning(!running)}>
          {running ? 'Pause' : orbit.elapsed ? 'Reprendre' : 'Démarrer'}
        </Button>
        <Button
          onClick={() => {
            setRunning(false);
            orbitRef.current = initialOrbit;
            setOrbit(initialOrbit);
          }}
        >
          Réinitialiser
        </Button>
        <label>
          Vitesse de lecture
          <select
            value={speed}
            onChange={(event) => setSpeed(Number(event.currentTarget.value))}
          >
            <option value="0.5">0,5×</option>
            <option value="1">1×</option>
            <option value="2">2×</option>
          </select>
        </label>
      </div>
      <div className="orbit-parameters">
        <label>
          Rayon <span aria-hidden="true">{parameters.radius} u</span>
          <input
            type="range"
            min="15"
            max="75"
            step="1"
            value={parameters.radius}
            aria-valuetext={`${parameters.radius} unités`}
            onChange={(event) =>
              setParameters({
                ...parameters,
                radius: Number(event.currentTarget.value),
              })
            }
          />
        </label>
        <label>
          Fréquence{' '}
          <span aria-hidden="true">
            {metric.format(parameters.frequency)} Hz
          </span>
          <input
            type="range"
            min="0.25"
            max="1.5"
            step="0.25"
            value={parameters.frequency}
            aria-valuetext={`${metric.format(parameters.frequency)} hertz`}
            onChange={(event) =>
              setParameters({
                ...parameters,
                frequency: Number(event.currentTarget.value),
              })
            }
          />
        </label>
      </div>
      <dl className="orbit-metrics">
        <div>
          <dt>Temps simulé</dt>
          <dd>{metric.format(orbit.elapsed)} s</dd>
        </div>
        <div>
          <dt>Position X</dt>
          <dd>{metric.format(position.x)} u</dd>
        </div>
        <div>
          <dt>Position Y</dt>
          <dd>{metric.format(position.y)} u</dd>
        </div>
      </dl>
    </section>
  );
}
