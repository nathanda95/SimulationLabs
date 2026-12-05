import { useEffect, useRef } from 'react';
import type { DisplayStatus } from './model';
import './planet.css';

const officialWorlds = new Set([
  'world-01',
  'world-02',
  'world-03',
  'world-04',
  'world-05',
  'world-06',
  'world-07',
  'world-08',
  'world-09',
  'world-10',
  'world-11',
  'world-12',
]);

const artRoot = import.meta.env.BASE_URL + 'visual/planets/';

export function Planet({
  worldId,
  status,
  detail = false,
}: {
  worldId: string;
  status: DisplayStatus;
  detail?: boolean;
}) {
  const id = officialWorlds.has(worldId) ? worldId : undefined;
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const planet = ref.current;
    if (!detail || !id || !planet || !window.IntersectionObserver) return;

    let visible = false;
    function update() {
      planet?.toggleAttribute('data-in-motion', visible && !document.hidden);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false;
      update();
    });
    observer.observe(planet);
    document.addEventListener('visibilitychange', update);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
      planet.removeAttribute('data-in-motion');
    };
  }, [detail, id]);

  return (
    <span
      ref={ref}
      className="campaign-planet"
      data-detail={detail || undefined}
      data-status={status}
      aria-hidden="true"
    >
      {id && (
        <picture>
          {detail && (
            <source
              media="(max-width: 639px)"
              srcSet={artRoot + id + '-mobile.webp?v=3'}
            />
          )}
          <img
            src={
              artRoot + id + (detail ? '-portrait.webp?v=3' : '-thumb.webp?v=3')
            }
            alt=""
            width={detail ? 720 : 208}
            height={detail ? 720 : 208}
            decoding="async"
            onLoad={(event) => {
              event.currentTarget.hidden = false;
            }}
            onError={(event) => {
              event.currentTarget.hidden = true;
            }}
          />
        </picture>
      )}
    </span>
  );
}
