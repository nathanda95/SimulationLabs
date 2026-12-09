import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { Button } from '@simulation-academy/ui';
import type { ChartPoint } from './galaxy-model';
import './voyage.css';

const french = {
  discovery: 'Première découverte',
  travel: 'Voyage interplanétaire',
  departure: 'Départ depuis',
  skip: 'Passer la transition',
  cancel: 'Annuler le voyage',
};

export type Trip = {
  target: ChartPoint;
  first: boolean;
  transit?: { path: string; origin: ChartPoint };
};
export function Voyage({
  trip,
  onCancel,
  destination,
  planet,
  background,
  labels = french,
}: {
  trip: Trip;
  onCancel: () => void;
  destination: string;
  planet: (node: ChartPoint, detail?: boolean) => ReactNode;
  background?: string;
  labels?: typeof french;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef(onCancel);
  useEffect(() => {
    cancel.current = onCancel;
  }, [onCancel]);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    const length = trip.first ? 4500 : 2400;
    const timer = window.setTimeout(() => location.assign(destination), length);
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
  }, [destination, trip]);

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
      <div
        className="galaxy-flight-scene"
        aria-hidden="true"
        style={
          background ? { backgroundImage: `url("${background}")` } : undefined
        }
      >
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
          <div className="galaxy-flight-departure">{planet(origin)}</div>
        )}
        <div className="galaxy-flight-arrival">{planet(trip.target, true)}</div>
        <div className="galaxy-flight-path" />
        {!trip.transit && <span className="galaxy-probe">◇</span>}
      </div>
      <div className="galaxy-flight-content">
        <span className="sa-eyebrow">
          {trip.first ? labels.discovery : labels.travel}
        </span>
        <h2 id="voyage-title">{trip.target.title}</h2>
        {trip.transit && (
          <p>
            {labels.departure} {trip.transit.origin.title}
          </p>
        )}
        <div className="galaxy-actions">
          <a className="galaxy-primary" href={destination}>
            {labels.skip}
          </a>
          <Button onClick={onCancel}>{labels.cancel}</Button>
        </div>
      </div>
    </dialog>
  );
}
