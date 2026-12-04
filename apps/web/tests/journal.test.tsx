// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import { JournalPanel } from '../src/journal/journal';

const read = (url: string, options?: RequestInit): Promise<Response> => {
  if (options?.method === 'POST' || options?.method === 'PATCH') {
    const draft = JSON.parse(String(options.body));
    return Promise.resolve(
      Response.json({
        id: 'fixture-note',
        experimentId: 'fixture-experiment-a',
        updatedAt: '2026-12-01T10:00:00Z',
        ...draft,
      }),
    );
  }
  if (options?.method === 'DELETE')
    return Promise.resolve(new Response(null, { status: 204 }));
  if (url.startsWith('/api/notes')) return Promise.resolve(Response.json([]));
  return Promise.resolve(new Response(null, { status: 404 }));
};
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test('création liée, états de sauvegarde, édition et suppression confirmée', async () => {
  const user = userEvent.setup();
  const api = vi.fn(read);
  vi.stubGlobal('fetch', api);
  render(<JournalPanel experimentId="fixture-experiment-a" />);
  expect(await screen.findByText('Ton carnet est encore vide.')).toBeTruthy();
  expect(api.mock.calls[0]?.[0]).toBe(
    '/api/notes?experimentId=fixture-experiment-a',
  );
  fireEvent.change(screen.getByLabelText('Titre'), {
    target: { value: 'Observation fictive' },
  });
  fireEvent.change(screen.getByLabelText('Observation en Markdown'), {
    target: { value: '**Repère cyan**' },
  });
  expect(screen.getByRole('status').textContent).toBe(
    'Brouillon non enregistré',
  );
  await user.click(screen.getByRole('button', { name: 'Enregistrer' }));
  expect(await screen.findByText('Enregistré')).toBeTruthy();
  expect(JSON.parse(String(api.mock.calls[1]?.[1]?.body)).experimentId).toBe(
    'fixture-experiment-a',
  );
  fireEvent.change(screen.getByLabelText('Titre'), {
    target: { value: 'Observation mise à jour' },
  });
  await user.click(screen.getByRole('button', { name: 'Enregistrer' }));
  expect(
    await screen.findByRole('button', { name: /Observation mise à jour/ }),
  ).toBeTruthy();
  expect(api.mock.calls[2]?.[1]?.method).toBe('PATCH');
  await user.click(screen.getByRole('button', { name: 'Supprimer' }));
  expect(api).toHaveBeenCalledTimes(3);
  await user.click(
    screen.getByRole('button', { name: 'Confirmer la suppression' }),
  );
  expect(await screen.findByText('Note supprimée.')).toBeTruthy();
  expect(api.mock.calls[3]?.[1]?.method).toBe('DELETE');
});

test('l’aperçu conserve le Markdown et filtre HTML brut, images et URL non autorisées', async () => {
  vi.stubGlobal('fetch', vi.fn(read));
  render(<JournalPanel />);
  await screen.findByLabelText('Observation en Markdown');
  fireEvent.change(screen.getByLabelText('Observation en Markdown'), {
    target: {
      value:
        '**Observation fictive**\n\n<mark>Marqueur HTML brut</mark>\n\n![Image fictive](https://example.invalid/fixture.png)\n\n[Lien fictif](data:text/plain,fixture)',
    },
  });
  const preview = screen.getByRole('region', { name: 'Aperçu Markdown' });
  expect(within(preview).getByText('Observation fictive').tagName).toBe(
    'STRONG',
  );
  expect(preview.querySelector('mark')).toBeNull();
  expect(preview.querySelector('img')).toBeNull();
  expect(preview.querySelector('a')?.getAttribute('href')).not.toContain(
    'data:',
  );
});

test('un échec d’enregistrement laisse le brouillon intact', async () => {
  const user = userEvent.setup();
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, options?: RequestInit) =>
      url === '/api/notes' && options?.method === 'POST'
        ? new Response(null, { status: 500 })
        : Response.json([]),
    ),
  );
  render(<JournalPanel />);
  const title = await screen.findByLabelText<HTMLInputElement>('Titre');
  fireEvent.change(title, { target: { value: 'Brouillon fictif' } });
  await user.click(screen.getByRole('button', { name: 'Enregistrer' }));
  expect((await screen.findByRole('alert')).textContent).toContain(
    'Le brouillon reste affiché',
  );
  expect(title.value).toBe('Brouillon fictif');
});

test('la recherche conserve le brouillon et les liens ouvrent l’atelier ou l’export complet', async () => {
  const user = userEvent.setup();
  vi.stubGlobal(
    'fetch',
    vi.fn(async () =>
      Response.json([
        {
          id: 'fixture-a',
          title: 'Trajectoire',
          bodyMd: 'Référence cyan',
          experimentId: 'fixture-experiment-a',
          updatedAt: '2026-12-01T10:00:00Z',
        },
        {
          id: 'fixture-b',
          title: 'Vitesse',
          bodyMd: 'Mesure fictive',
          experimentId: null,
          updatedAt: '2026-12-01T10:00:00Z',
        },
      ]),
    ),
  );
  render(
    <JournalPanel
      experiments={[
        { id: 'fixture-experiment-a', title: 'Expérience fictive' },
      ]}
    />,
  );
  await user.type(await screen.findByLabelText('Titre'), 'Brouillon');
  await user.type(screen.getByRole('searchbox'), 'REFERENCE');
  expect(screen.getByRole('button', { name: /Trajectoire/ })).toBeTruthy();
  expect(screen.queryByRole('button', { name: /Vitesse/ })).toBeNull();
  expect(
    screen.getByRole<HTMLInputElement>('textbox', { name: 'Titre' }).value,
  ).toBe('Brouillon');
  expect(
    screen
      .getByRole('link', { name: 'Ouvrir l’atelier associé' })
      .getAttribute('href'),
  ).toBe('/lab/fixture-experiment-a?tab=carnet');
  expect(
    screen.getByRole('link', { name: 'Exporter en JSON' }).getAttribute('href'),
  ).toBe('/api/notes/export?format=json');
  expect(
    screen
      .getByRole('link', { name: 'Exporter en Markdown' })
      .getAttribute('href'),
  ).toBe('/api/notes/export?format=markdown');
});
