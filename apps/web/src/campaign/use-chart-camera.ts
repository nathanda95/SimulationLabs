import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { chartHeight, chartWidth } from './galaxy-model';

const clamp = (zoom: number) => Math.min(2.4, Math.max(1, zoom));

export function useChartCamera(reduced: boolean) {
  const viewport = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const held = useRef<{
    id: number;
    x: number;
    y: number;
    left: number;
    top: number;
    moved: boolean;
  } | null>(null);
  const suppressClick = useRef(false);
  const pending = useRef<{
    x: number;
    y: number;
    behavior: ScrollBehavior;
  } | null>(null);
  const [zoom, setZoom] = useState(1);

  function position(x: number, y: number, targetZoom = zoom, smooth = true) {
    const behavior = smooth && !reduced ? 'smooth' : 'instant';
    function center() {
      if (!viewport.current || !scene.current) return;
      viewport.current.scrollTo({
        left: x * scene.current.offsetWidth - viewport.current.clientWidth / 2,
        top: y * scene.current.offsetHeight - viewport.current.clientHeight / 2,
        behavior,
      });
    }
    const next = clamp(targetZoom);
    if (next === zoom) center();
    else {
      pending.current = { x, y, behavior };
      setZoom(next);
    }
  }

  useEffect(() => {
    if (!pending.current || !viewport.current || !scene.current) return;
    const { x, y, behavior } = pending.current;
    pending.current = null;
    viewport.current.scrollTo({
      left: x * scene.current.offsetWidth - viewport.current.clientWidth / 2,
      top: y * scene.current.offsetHeight - viewport.current.clientHeight / 2,
      behavior,
    });
  }, [zoom]);

  function adjust(amount: number) {
    const view = viewport.current;
    if (!view || !scene.current) return;
    position(
      (view.scrollLeft + view.clientWidth / 2) / scene.current.offsetWidth,
      (view.scrollTop + view.clientHeight / 2) / scene.current.offsetHeight,
      zoom + amount,
      false,
    );
  }

  function focus(x: number, y: number) {
    position(x / chartWidth, y / chartHeight, Math.max(zoom, 1.65));
  }

  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    suppressClick.current = false;
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    const view = event.currentTarget;
    held.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      left: view.scrollLeft,
      top: view.scrollTop,
      moved: false,
    };
  }

  function pointerMove(event: PointerEvent<HTMLDivElement>) {
    const drag = held.current;
    if (!drag || drag.id !== event.pointerId || event.buttons !== 1) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    if (!drag.moved) event.currentTarget.setPointerCapture(event.pointerId);
    drag.moved = true;
    suppressClick.current = true;
    event.currentTarget.scrollTo({
      left: drag.left - dx,
      top: drag.top - dy,
      behavior: 'instant',
    });
  }

  function keyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return;
    if (event.key === '+' || event.key === '-') {
      event.preventDefault();
      adjust(event.key === '+' ? 0.25 : -0.25);
    }
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-92, 0],
      ArrowRight: [92, 0],
      ArrowUp: [0, -92],
      ArrowDown: [0, 92],
    };
    const move = moves[event.key];
    if (move) {
      event.preventDefault();
      event.currentTarget.scrollBy({
        left: move[0],
        top: move[1],
        behavior: reduced ? 'instant' : 'smooth',
      });
    }
  }

  return {
    zoom,
    viewport,
    scene,
    adjust,
    focus,
    suppressClick,
    reset: () => position(0, 0, 1, false),
    pointerDown,
    pointerMove,
    keyDown,
    stopDrag: () => {
      held.current = null;
    },
  };
}
