// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import type { DashboardSummary } from '@simulation-academy/domain';
import { DashboardPage } from '../src/dashboard/dashboard';

const activity = {
  id: 'fixture-a',
  title: 'Activité fictive',
  worldTitle: 'Monde fictif',
  summary: 'Démo.',
};
const initial: DashboardSummary = {
  firstVisit: true,
  catalogMode: 'fixture',
  totalXp: 0,
  experiments: { completed: 0, total: 2 },
  bosses: { completed: 0, total: 1 },
  medalCount: 0,
  noteCount: 0,
  resume: null,
  resumedMissionStartedAt: null,
  next: activity,
  victory: null,
  recentPieces: [],
};
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

test('accueil du premier lancement à partir des états serveur', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json(initial)),
  );
  render(<DashboardPage />);
  expect(await screen.findByText('0 XP', { exact: true })).toBeTruthy();
  expect(
    screen.getByText('Ton laboratoire est prêt pour ta première expérience.'),
  ).toBeTruthy();
  expect(
    screen.getByRole('button', { name: /Démarrer l’expérience/ }),
  ).toBeTruthy();
});

test('reprise directe et résumé de victoire issu du serveur', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2027-01-20T10:00:00Z'));
  vi.stubGlobal(
    'fetch',
    vi.fn(async () =>
      Response.json({
        ...initial,
        firstVisit: false,
        totalXp: 100,
        resume: activity,
        resumedMissionStartedAt: '2026-12-01T10:00:00Z',
        victory: {
          ...activity,
          tier: 'bronze',
          awardedAt: '2026-12-01T10:00:00Z',
        },
      } satisfies DashboardSummary),
    ),
  );
  render(<DashboardPage />);
  expect(
    (
      await screen.findByRole('link', { name: /Reprendre l’expérience/ })
    ).getAttribute('href'),
  ).toBe('/lab/fixture-a');
  expect(screen.getByText('100 XP', { exact: true })).toBeTruthy();
  expect(screen.getByText('Bronze', { exact: true })).toBeTruthy();
});

test('le QG récupère le premier parcours après une panne réseau', async () => {
  const request = vi
    .fn()
    .mockRejectedValueOnce(new TypeError())
    .mockResolvedValueOnce(Response.json(initial))
    .mockResolvedValueOnce(new Response(null, { status: 503 }));
  vi.stubGlobal('fetch', request);
  render(<DashboardPage />);
  expect((await screen.findByRole('alert')).textContent).toBe(
    'QG indisponible.',
  );
  fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
  fireEvent.click(
    await screen.findByRole('button', { name: /Démarrer l’expérience/ }),
  );
  expect(
    await screen.findByRole('button', { name: 'Réessayer d’ouvrir l’atelier' }),
  ).toBeTruthy();
  expect(
    screen
      .getByRole('link', { name: /Choisir une autre mission/ })
      .getAttribute('href'),
  ).toBe('/campaign');
});
