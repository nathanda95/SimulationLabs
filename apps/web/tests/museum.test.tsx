// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { MuseumPage, MuseumThumbnail } from '../src/museum/museum';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test('la miniature de secours couvre l’absence de vignette et l’échec du chargement', () => {
  const fallback = render(<MuseumThumbnail kind={null} />);
  expect(screen.getByText('Miniature indisponible')).toBeTruthy();
  fallback.unmount();
  render(<MuseumThumbnail kind="orbit-preview" />);
  fireEvent.error(screen.getByRole('img'));
  expect(screen.queryByRole('img')).toBeNull();
  expect(screen.getByText('Miniature indisponible')).toBeTruthy();
});

test('la galerie affiche la visibilité privée et la destination du détail', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) =>
      url === '/api/museum'
        ? Response.json([
            {
              id: 'fixture-piece',
              title: 'Pièce fictive',
              thumbnail: null,
              visibility: 'private',
              createdAt: '2026-12-01T10:00:00Z',
            },
          ])
        : Response.json({ experiments: [] }),
    ),
  );
  render(<MuseumPage />);
  const link = await screen.findByRole('link', { name: 'Pièce fictive' });
  expect(link.getAttribute('href')).toBe('/museum/fixture-piece');
  expect(screen.getByText('Privée')).toBeTruthy();
});
