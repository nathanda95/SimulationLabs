// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { OrbitSimulation } from '../src/workshop/orbit-simulation';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test('les contrôles modifient les mesures, la pause fige et reset revient au départ', () => {
  const { frames, tick } = frameClock();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  render(<OrbitSimulation />);
  expect(
    screen.getByText('Canvas indisponible. Les mesures restent accessibles.'),
  ).toBeTruthy();
  expect(frames.size).toBe(0);
  fireEvent.change(screen.getByRole('slider', { name: 'Rayon' }), {
    target: { value: '65' },
  });
  expect(screen.getByText('65,00 u')).toBeTruthy();
  fireEvent.change(screen.getByRole('slider', { name: 'Fréquence' }), {
    target: { value: '1' },
  });
  fireEvent.change(
    screen.getByRole('combobox', { name: 'Vitesse de lecture' }),
    { target: { value: '2' } },
  );
  fireEvent.click(screen.getByRole('button', { name: 'Démarrer' }));
  tick(0);
  tick(50);
  expect(screen.getByText('0,10 s')).toBeTruthy();
  expect(screen.getByText('52,59 u')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
  expect(frames.size).toBe(0);
  expect(screen.getByText('0,10 s')).toBeTruthy();

  fireEvent.click(screen.getByRole('button', { name: 'Reprendre' }));
  tick(5000);
  tick(5050);
  expect(screen.getByText('0,20 s')).toBeTruthy();
  for (let count = 0; count < 2; count++) {
    fireEvent.click(screen.getByRole('button', { name: 'Réinitialiser' }));
    expect(frames.size).toBe(0);
    expect(screen.getByText('0,00 s')).toBeTruthy();
    expect(screen.getByText('65,00 u')).toBeTruthy();
  }
});

test('Canvas dessine, suspend en arrière-plan et libère la boucle et l’observateur', () => {
  const { frames, tick } = frameClock();
  const visibility = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  const context = {
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    setLineDash: vi.fn(),
    beginPath: vi.fn(),
    ellipse: vi.fn(),
    arc: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    context as unknown as CanvasRenderingContext2D,
  );
  vi.spyOn(
    HTMLCanvasElement.prototype,
    'getBoundingClientRect',
  ).mockReturnValue(new DOMRect(0, 360, 500, 300));
  const observe = vi.fn();
  const disconnect = vi.fn();
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = observe;
      disconnect = disconnect;
    },
  );
  const view = render(<OrbitSimulation />);
  expect(observe).toHaveBeenCalledOnce();
  expect(context.ellipse).toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Démarrer' }));
  tick(0);
  tick(50);
  expect(screen.getByText('0,05 s')).toBeTruthy();
  visibility.mockReturnValue(true);
  act(() => document.dispatchEvent(new Event('visibilitychange')));
  expect(frames.size).toBe(0);
  visibility.mockReturnValue(false);
  act(() => document.dispatchEvent(new Event('visibilitychange')));
  tick(6000);
  expect(screen.getByText('0,05 s')).toBeTruthy();
  expect(frames.size).toBe(1);
  view.unmount();
  expect(disconnect).toHaveBeenCalledOnce();
  expect(frames.size).toBe(0);
  act(() => document.dispatchEvent(new Event('visibilitychange')));
  expect(frames.size).toBe(0);
});

function frameClock() {
  const frames = new Map<number, FrameRequestCallback>();
  let next = 0;
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frames.set(++next, callback);
    return next;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id));
  return {
    frames,
    tick: (now: number) =>
      act(() => {
        for (const [id, callback] of [...frames]) {
          frames.delete(id);
          callback(now);
        }
      }),
  };
}
