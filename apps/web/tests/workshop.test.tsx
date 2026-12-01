// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import fixture from '../../../content/campaign.json' with { type: 'json' };
import { Workshop } from '../src/workshop/workshop';

const activity = fixture.experiments[0]!;
const details = {
  status: 'in_progress',
  objectives: activity.tiers.bronze,
  content: activity.workshop,
};
const props = {
  nodeId: activity.id,
  title: activity.title,
  back: '/campaign/fixture-world',
  signedIn: true,
  onReauthenticate: () => undefined,
};
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  history.replaceState(null, '', '/');
});

test('les blocs, objectifs et indices se rendent sans quitter la mission', async () => {
  const user = userEvent.setup();
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json(details)),
  );
  render(<Workshop {...props} />);
  const panel = await screen.findByRole('tabpanel', { name: 'Mission' });
  expect(
    within(panel).getByRole('heading', { name: 'Brief fictif' }),
  ).toBeTruthy();
  expect(
    within(panel).getByRole('heading', { name: 'État de référence' }),
  ).toBeTruthy();
  expect(screen.getByText(activity.tiers.bronze[0]!)).toBeTruthy();
  const firstHint = activity.workshop!.hints[0]!;
  const secondHint = activity.workshop!.hints[1]!;
  expect(screen.queryByText(firstHint)).toBeNull();
  const reveal = screen.getByRole('button', {
    name: 'Révéler l’indice suivant',
  });
  await user.click(reveal);
  expect(screen.getByText(firstHint)).toBeTruthy();
  expect(screen.queryByText(secondHint)).toBeNull();
  await user.click(reveal);
  expect(screen.getByText(secondHint)).toBeTruthy();
  expect(
    screen.getByRole<HTMLButtonElement>('button', {
      name: 'Tous les indices sont affichés',
    }).disabled,
  ).toBe(true);
});

test('six onglets, flèches et URL restaurée au remontage', async () => {
  const user = userEvent.setup();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  history.replaceState(null, '', '/lab/fixture-experiment-a?tab=cours');
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json(details)),
  );
  const view = render(<Workshop {...props} />);
  const course = await screen.findByRole('tab', {
    name: 'Cours',
    selected: true,
  });
  expect(screen.getAllByRole('tab')).toHaveLength(6);
  course.focus();
  await user.keyboard('{ArrowRight}');
  expect(document.activeElement).toBe(
    screen.getByRole('tab', { name: 'Simulation', selected: true }),
  );
  expect(location.search).toBe('?tab=simulation');
  await user.keyboard('{End}');
  expect(
    screen.getByRole('tabpanel', { name: 'Mon code' }).textContent,
  ).toContain('Aucun bloc');
  expect(screen.getByRole('heading', { name: 'Objectifs' })).toBeTruthy();
  view.unmount();
  render(<Workshop {...props} />);
  expect(
    await screen.findByRole('tab', { name: 'Mon code', selected: true }),
  ).toBeTruthy();
});

test('un atelier verrouillé ne rend aucun bloc', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(null, { status: 409 })),
  );
  render(<Workshop {...props} />);
  expect((await screen.findByRole('alert')).textContent).toContain('prérequis');
  expect(screen.queryByRole('tablist')).toBeNull();
});

test('une erreur réseau propose un réessai sans perdre l’onglet demandé', async () => {
  const user = userEvent.setup();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  history.replaceState(null, '', '/lab/fixture-experiment-a?tab=simulation');
  const fetchMock = vi
    .fn(async () => Response.json(details))
    .mockRejectedValueOnce(new Error('Réseau'));
  vi.stubGlobal('fetch', fetchMock);
  render(<Workshop {...props} />);
  expect((await screen.findByRole('alert')).textContent).toContain(
    'Atelier indisponible',
  );
  await user.click(screen.getByRole('button', { name: 'Réessayer' }));
  expect(
    await screen.findByRole('tab', { name: 'Simulation', selected: true }),
  ).toBeTruthy();
});
