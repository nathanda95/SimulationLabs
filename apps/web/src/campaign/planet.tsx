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

const frameSize = 240;
const columns = 8;
const frameCount = 48;
const frameInterval = 1000 / 12;
const artRoot = import.meta.env.BASE_URL + 'visual/planets/';

function planetImage(id: string, variant: 'thumb' | 'portrait' | 'atlas') {
  return `${artRoot}${id}-${variant}.webp?v=2`;
}

function PlanetRotation({ id }: { id: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !window.IntersectionObserver) return;
    const context = canvas.getContext('2d');
    if (!context) return;

    const staticMode = window.matchMedia(
      '(prefers-reduced-motion: reduce), (max-width: 639px)',
    );
    let inView = false;
    let atlas: HTMLImageElement | undefined;
    let frame = 0;
    let contextLost = false;
    let timer: number | undefined;

    function pause() {
      window.clearInterval(timer);
      timer = undefined;
    }

    function sync() {
      if (contextLost || !inView || document.hidden || staticMode.matches) {
        pause();
        if (staticMode.matches && canvas) canvas.hidden = true;
        return;
      }

      if (!atlas) {
        atlas = new Image();
        atlas.onload = sync;
        atlas.src = planetImage(id, 'atlas');
      }

      const image = atlas;
      if (!image.complete || !image.naturalWidth || timer !== undefined) return;
      timer = window.setInterval(() => {
        if (!context || !canvas) return;
        context.clearRect(0, 0, frameSize, frameSize);
        context.drawImage(
          image,
          (frame % columns) * frameSize,
          Math.floor(frame / columns) * frameSize,
          frameSize,
          frameSize,
          0,
          0,
          frameSize,
          frameSize,
        );
        canvas.hidden = false;
        frame = (frame + 1) % frameCount;
      }, frameInterval);
    }

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry?.isIntersecting ?? false;
      sync();
    });
    observer.observe(canvas.parentElement ?? canvas);
    document.addEventListener('visibilitychange', sync);
    staticMode.addEventListener('change', sync);
    function onContextLost() {
      contextLost = true;
      pause();
      if (canvas) canvas.hidden = true;
    }

    function onContextRestored() {
      contextLost = false;
      sync();
    }

    canvas.addEventListener('contextlost', onContextLost);
    canvas.addEventListener('contextrestored', onContextRestored);

    return () => {
      pause();
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
      staticMode.removeEventListener('change', sync);
      canvas.removeEventListener('contextlost', onContextLost);
      canvas.removeEventListener('contextrestored', onContextRestored);
      if (atlas) atlas.onload = null;
    };
  }, [id]);

  return <canvas ref={ref} width={frameSize} height={frameSize} hidden />;
}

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
  return (
    <span
      className="campaign-planet"
      data-detail={detail || undefined}
      data-status={status}
      aria-hidden="true"
    >
      {id && (
        <img
          src={planetImage(id, detail ? 'portrait' : 'thumb')}
          alt=""
          width={detail ? 640 : 208}
          height={detail ? 640 : 208}
          decoding="async"
          onError={(event) => {
            event.currentTarget.hidden = true;
          }}
        />
      )}
      {detail && id && <PlanetRotation key={id} id={id} />}
    </span>
  );
}
