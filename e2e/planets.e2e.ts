import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import fixture from '../content/campaign.json' with { type: 'json' };

const worldId = 'world-01';
const world = { ...fixture.worlds[0], id: worldId };
const catalog = {
  ...fixture,
  worlds: [world],
  experiments: fixture.experiments.map((experiment) => ({
    ...experiment,
    worldId,
  })),
};

async function usePlanetFixture(page: Page) {
  await page.route('**/api/campaign', (route) =>
    route.fulfill({ json: catalog }),
  );
  await page.route('**/api/progress', (route) =>
    route.fulfill({
      json: {
        catalogMode: fixture.mode,
        catalogVersion: fixture.version,
        nodes: [{ nodeId: worldId, status: 'available' }],
      },
    }),
  );
}

test('la fiche anime uniquement le portrait visible et respecte le mouvement réduit', async ({
  page,
}) => {
  await usePlanetFixture(page);
  await page.goto('/campaign');
  const link = page.getByRole('link', { name: /Monde fictif.*Disponible/ });
  await expect(link.locator('img')).toHaveJSProperty('naturalWidth', 208);
  await link.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(new RegExp('/campaign/' + worldId + '$'));

  const portrait = page.locator('.system-map .campaign-planet img');
  await expect
    .poll(() =>
      portrait.evaluate((image) => (image as HTMLImageElement).currentSrc),
    )
    .toContain('-portrait.webp');
  await expect(portrait).toHaveJSProperty('complete', true);
  await expect(portrait).toHaveCSS('animation-play-state', 'running');
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', {
      value: true,
      configurable: true,
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(portrait).toHaveCSS('animation-play-state', 'paused');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(portrait).toHaveCSS('animation-name', 'none');
  await page.goBack();
  await expect(link).toBeVisible();
});

test('la fiche mobile conserve un portrait fixe et le repli en cas d’erreur', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await usePlanetFixture(page);
  await page.goto('/campaign/' + worldId);
  const planet = page.locator('.system-map .campaign-planet');
  await expect(planet.locator('img')).toHaveJSProperty('complete', true);
  await expect(planet.locator('img')).toHaveCSS('animation-name', 'none');
  await expect(
    page.getByRole('list', { name: 'Liste des activités' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Carte orbitale' }).click();
  await expect(
    page.getByRole('region', { name: 'Carte orbitale défilante' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Agrandir le zoom' }).click();
  await expect(page.getByLabel('Niveau de zoom')).toHaveText('125 %');
  await page.getByRole('button', { name: 'Liste', exact: true }).click();
  await expect
    .poll(() =>
      planet
        .locator('img')
        .evaluate((image) => (image as HTMLImageElement).currentSrc),
    )
    .toContain('-mobile.webp');
  await page.route(/-(mobile|portrait)\.webp/, (route) => route.abort());
  await page.reload();
  await expect(planet.locator('img')).toBeHidden();
  await expect(planet).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Monde fictif', exact: true }),
  ).toBeVisible();
});
