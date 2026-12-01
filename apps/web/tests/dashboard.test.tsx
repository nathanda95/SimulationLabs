// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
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
  next: activity,
  victory: null,
  recentPieces: [],
};
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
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
  vi.stubGlobal(
    'fetch',
    vi.fn(async () =>
      Response.json({
        ...initial,
        firstVisit: false,
        totalXp: 100,
        resume: activity,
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
