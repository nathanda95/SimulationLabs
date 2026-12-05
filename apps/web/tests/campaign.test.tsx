// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import fixture from '../../../content/campaign.json' with { type: 'json' };
import { CampaignPage } from '../src/campaign/campaign';
import { CampaignGraph } from '../src/campaign/graph';
import { positionNodes } from '../src/campaign/model';
import type { MapNode } from '../src/campaign/model';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test('la carte et la liste présentent les mêmes destinations au clavier', async () => {
  const user = userEvent.setup();
  const nodes: MapNode[] = [
    {
      id: 'fixture-a',
      title: 'Monde fictif A',
      kind: 'world',
      status: 'available',
      number: '01',
      prerequisites: [],
    },
    {
      id: 'fixture-b',
      title: 'Monde fictif B',
      kind: 'world',
      status: 'locked',
      number: '02',
      prerequisites: ['fixture-a'],
    },
  ];
  expect(
    positionNodes(nodes).connections.map(({ start, end }) => [
      start.id,
      end.id,
    ]),
  ).toEqual([['fixture-a', 'fixture-b']]);
  render(<CampaignGraph nodes={nodes} worldLinks />);
  const world = screen.getByRole('link', { name: /Monde fictif B/ });
  expect(world.getAttribute('href')).toBe('/campaign/fixture-b');
  await user.tab();
  expect(document.activeElement).toBe(
    screen.getByRole('button', { name: 'Carte' }),
  );
  await user.tab();
  await user.keyboard('{Enter}');
  const list = screen.getByRole('list', { name: 'Liste des mondes' });
  expect(
    within(list)
      .getByRole('link', { name: /Monde fictif B/ })
      .getAttribute('href'),
  ).toBe('/campaign/fixture-b');
});

test('un nœud verrouillé peut être inspecté mais son démarrage est désactivé', async () => {
  const user = userEvent.setup();
  const first = fixture.experiments[0]!;
  const second = fixture.experiments[1]!;
  const fetchMock = vi.fn(async (url: string) =>
    url === '/api/campaign'
      ? Response.json(fixture)
      : Response.json({
          catalogMode: 'fixture',
          catalogVersion: fixture.version,
          nodes: [
            { nodeId: fixture.worlds[0]!.id, status: 'available' },
            { nodeId: first.id, status: 'available' },
            { nodeId: second.id, status: 'locked' },
          ],
        }),
  );
  vi.stubGlobal('fetch', fetchMock);
  render(<CampaignPage worldId={fixture.worlds[0]!.id} />);
  const locked = await screen.findByRole('button', {
    name: new RegExp(second.title),
  });
  await user.click(locked);
  const panel = screen.getByRole('region', { name: second.title });
  expect(within(panel).getByText(first.title)).toBeTruthy();
  const start = within(panel).getByRole<HTMLButtonElement>('button', {
    name: 'Ouvrir l’atelier',
  });
  expect(start.disabled).toBe(true);
  await user.click(start);
  expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
    '/api/campaign',
    '/api/progress',
  ]);
});

test('une session anonyme laisse la carte consultable et affiche la connexion', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) =>
      url === '/api/campaign'
        ? Response.json(fixture)
        : new Response(null, { status: 401 }),
    ),
  );
  render(<CampaignPage />);
  expect(
    await screen.findByRole('heading', { name: 'L’univers des simulations' }),
  ).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Se connecter' })).toBeTruthy();
  expect(
    screen.getByRole('button', {
      name: /Monde fictif(?! suivant).*Session requise/,
    }),
  ).toBeTruthy();
});
