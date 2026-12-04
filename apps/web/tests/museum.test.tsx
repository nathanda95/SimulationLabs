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

test('la recherche textuelle et le filtre de tags se combinent', async () => {
  const piece = {
    thumbnail: null,
    visibility: 'private',
    createdAt: '2026-12-01T10:00:00Z',
  };
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) =>
      url === '/api/museum'
        ? Response.json([
            {
              ...piece,
              id: 'a',
              title: 'Trajectoire',
              description: 'Étude du signal',
              tags: ['orbite'],
            },
            { ...piece, id: 'b', title: 'Signal magnétique', tags: ['champ'] },
          ])
        : Response.json({ experiments: [] }),
    ),
  );
  render(<MuseumPage />);
  await screen.findByRole('link', { name: 'Trajectoire' });
  fireEvent.change(screen.getByRole('searchbox'), {
    target: { value: 'etude' },
  });
  expect(screen.queryByRole('link', { name: 'Signal magnétique' })).toBeNull();
  fireEvent.change(screen.getByLabelText('Filtrer par tag'), {
    target: { value: 'champ' },
  });
  expect(screen.getByRole('status').textContent).toBe('Aucune pièce trouvée.');
});
