import { expect, test } from '@playwright/test';

test('le lecteur lance un WASM isolé, relance le dernier build et se démonte', async ({
  page,
  baseURL,
}) => {
  const login = await page.request.post('/api/login', {
    headers: { Origin: baseURL! },
    data: {
      email: 'e2e-b@example.invalid',
      password: process.env.E2E_PASSWORD,
    },
  });
  expect(login.status()).toBe(204);

  const first = 'a'.repeat(40);
  const next = 'b'.repeat(40);
  const assets = 'http://127.0.0.2:15181';
  const id = 'fixture-build';
  const digest = `sha256:${'c'.repeat(64)}`;
  let latest = first;
  let unavailable = false;
  const source = (commit: string) => ({
    state: 'available',
    artifact: { id, commit, digest },
  });

  await page.route('**/api/lab/fixture-experiment-a/simulations', (route) =>
    route.fulfill({ json: { demo: source(first), personal: source(latest) } }),
  );
  let historyUnavailable = false;
  await page.route('**/api/lab/fixture-experiment-a/builds', (route) =>
    route.fulfill({
      json: {
        projectId: id,
        ciAvailable: !historyUnavailable,
        latest: first,
        proof: null,
        versions: [
          { commit: first, digest, publishedAt: '2026-12-01T10:00:00Z' },
        ],
        attempts: historyUnavailable
          ? []
          : [
              {
                runId: 1,
                commit: next,
                target: 'web',
                state: 'failed',
                createdAt: '2026-12-01T10:00:00Z',
              },
            ],
      },
    }),
  );
  await page.route('**/api/simulations/*/*/launch?*', (route) => {
    const commit = new URL(route.request().url()).pathname.split('/')[4];
    return unavailable
      ? route.fulfill({ status: 503 })
      : route.fulfill({
          json: { url: `${assets}/bundles/${id}/${commit}/fixture/index.html` },
        });
  });
  await page.route(`${assets}/bundles/**`, (route) => {
    if (route.request().url().endsWith('fixture.wasm'))
      return route.fulfill({
        contentType: 'application/wasm',
        body: Buffer.from([0, 97, 115, 109, 1, 0, 0, 0]),
      });
    return route.fulfill({
      contentType: 'text/html; charset=utf-8',
      body: `
      <p id="result">Chargement</p>
      <script>
        WebAssembly.instantiateStreaming(fetch('./fixture.wasm')).then(() => {
          let isolated = false;
          try { void parent.document; } catch { isolated = true; }
          document.querySelector('#result').textContent =
            isolated ? 'WASM isolé' : 'Isolation manquante';
        });
      </script>
    `,
    });
  });
  await page.goto('/lab/fixture-experiment-a?tab=simulation');
  const picker = page.getByLabel('Source de la simulation');
  await picker.selectOption('personal');
  await page.getByText('Historique des builds').click();
  await expect(page.getByText('Échec', { exact: true })).toBeVisible();
  await expect(page.getByText('Dernier build fonctionnel')).toBeVisible();
  historyUnavailable = true;
  await page.getByRole('button', { name: 'Actualiser les builds' }).click();
  await expect(
    page.getByText('Le suivi des builds est momentanément indisponible.'),
  ).toBeVisible();
  await expect(page.getByText('Dernier build fonctionnel')).toBeVisible();

  await page.getByRole('button', { name: 'Lancer la simulation' }).click();
  const personal = page.locator('iframe[title="Ma simulation"]');
  await expect(personal).toHaveAttribute('src', new RegExp(first));
  await expect(personal.contentFrame().getByText('WASM isolé')).toBeVisible();

  latest = next;
  await expect(personal).toHaveAttribute('src', new RegExp(first));
  await page.getByRole('button', { name: 'Recharger la simulation' }).click();
  await expect(personal).toHaveAttribute('src', new RegExp(next));
  await picker.selectOption('demo');
  await expect(personal).toHaveCount(0);
  unavailable = true;
  await page.getByRole('button', { name: 'Lancer la simulation' }).click();
  await expect(
    page.getByText('Impossible de charger cette simulation.'),
  ).toBeVisible();
  unavailable = false;
  await page.getByRole('button', { name: 'Réessayer', exact: true }).click();
  const demo = page.locator('iframe[title="Démo du cours"]');
  await expect(demo).toHaveAttribute('src', new RegExp(first));
  await page.getByRole('button', { name: 'Fermer la simulation' }).click();
  await expect(page.locator('iframe')).toHaveCount(0);
  await picker.selectOption('canvas');
  await expect(page.locator('canvas')).toBeVisible();
  await page.getByRole('tab', { name: 'Carnet' }).click();
  await expect(page.getByLabel('Observation en Markdown')).toBeVisible();
});
