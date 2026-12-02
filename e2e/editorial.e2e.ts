import { expect, test } from '@playwright/test';

test('atelier éditorial fictif et contrôle serveur des états', async ({
  page,
  context,
  baseURL,
}, testInfo) => {
  test.skip(
    process.env.EDITORIAL_RECETTE !== '1',
    'Utiliser la fixture éditoriale dédiée.',
  );
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const login = await page.request.post('/api/login', {
    headers: { Origin: baseURL! },
    data: {
      email: 'e2e-a@example.invalid',
      password: process.env.E2E_PASSWORD,
    },
  });
  expect(login.status()).toBe(204);
  await page.goto('/lab/fixture-experiment-a?tab=cours');
  await expect(
    page.getByRole('navigation', { name: 'Sommaire du cours' }),
  ).toBeVisible();
  await expect(page.getByRole('table')).toBeVisible();
  await expect(page.locator('.katex')).toHaveCount(2);
  await expect(
    page.getByRole('img', { name: 'Repère de recette' }),
  ).toBeVisible();
  await expect
    .poll(() =>
      page
        .getByRole('img', { name: 'Repère de recette' })
        .evaluate((img: HTMLImageElement) => img.naturalWidth),
    )
    .toBeGreaterThan(0);
  await expect(page.getByText('Concept essentiel')).toBeVisible();
  await expect(
    page.locator('code.language-cpp span[class^="hljs-"]').first(),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Copier le code' }).first().click();
  await expect(page.getByText('Code copié.')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    'int marker',
  );
  await page.screenshot({
    path: testInfo.outputPath('cours-fictif-desktop.png'),
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(390);
  await page.screenshot({
    path: testInfo.outputPath('cours-fictif-mobile.png'),
    fullPage: true,
  });
  await expect(
    page.getByRole('heading', { name: 'Cahier des charges' }),
  ).toHaveCount(0);
  await page.getByRole('tab', { name: 'Mission' }).click();
  await expect(
    page.getByRole('heading', { name: 'Cahier des charges' }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Étape fictive' }),
  ).toBeVisible();
  await page.getByRole('tab', { name: 'Défis' }).click();
  await expect(
    page.getByRole('heading', { name: 'Défi fictif' }),
  ).toBeVisible();
  const catalog = await (await page.request.get('/api/campaign')).json();
  for (const id of [
    'fixture-experiment-b',
    'fixture-experiment-next',
    'fixture-editorial-announced',
  ]) {
    expect((await page.request.get(`/api/lab/${id}`)).status()).toBe(409);
    expect(
      (
        await page.request.post(`/api/progress/${id}/start`, {
          headers: { Origin: baseURL! },
        })
      ).status(),
    ).toBe(409);
    expect(
      (
        await page.request.post(`/api/experiments/${id}/medals/bronze/claim`, {
          headers: { Origin: baseURL! },
          data: { catalogVersion: catalog.version, checkedCriteria: [0] },
        })
      ).status(),
    ).toBe(409);
  }
  await page.goto('/campaign/fixture-world');
  await expect(
    page.getByText('À venir', { exact: true }).first(),
  ).toBeVisible();
});
