// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import type { MuseumVersion } from '@simulation-academy/domain';
import { MuseumComparison } from '../src/museum/comparison';
import { MuseumPage, MuseumThumbnail } from '../src/museum/museum';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test('la miniature de secours couvre l’absence de vignette et l’échec du chargement', () => {
  const fallback = render(<MuseumThumbnail kind={null} />);
  expect(
    screen.getByRole('img', { name: 'Illustration générique de la pièce' }),
  ).toBeTruthy();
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
  expect(
    screen.getByRole('img', { name: 'Illustration générique de la pièce' }),
  ).toBeTruthy();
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

test('compare les paramètres de deux versions et indique unités incompatibles et valeurs absentes', () => {
  const basis: MuseumVersion = {
    id: 'initial',
    sequence: 1,
    title: 'Trajectoire initiale',
    description: '',
    createdAt: '2026-12-01T10:00:00Z',
    thumbnail: null,
    tags: [],
    artifact: null,
    measurements: [
      { kind: 'parameter', name: 'Rayon', value: 12, unit: 'm' },
      { kind: 'metric', name: 'Durée', value: 2, unit: 's' },
      { kind: 'metric', name: 'Longueur', value: 7, unit: 'm' },
    ],
  };
  const modified: MuseumVersion = {
    ...basis,
    title: 'Trajectoire modifiée',
    sequence: 2,
    id: 'second',
    measurements: [
      { kind: 'parameter', name: 'Rayon', value: 15, unit: 'm' },
      { kind: 'metric', name: 'Durée', value: 1, unit: 'min' },
    ],
  };
  render(<MuseumComparison versions={[modified, basis]} />);
  fireEvent.click(screen.getByText('Comparer des versions'));
  expect(screen.getByText('+3 m')).toBeTruthy();
  expect(screen.getByText('Unités incompatibles')).toBeTruthy();
  expect(screen.getAllByText('Donnée absente').length).toBe(2);
  fireEvent.change(screen.getByLabelText('Version comparée'), {
    target: { value: 'initial' },
  });
  expect(screen.getByText('Choisis deux versions différentes.')).toBeTruthy();
  expect(basis.measurements[0]?.value).toBe(12);
});
