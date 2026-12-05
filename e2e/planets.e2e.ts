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

test('la fiche anime uniquement le globe visible et respecte le mouvement réduit', async ({
  page,
}) => {
  await usePlanetFixture(page);
  await page.goto('/campaign');
  const link = page.getByRole('link', { name: /Monde fictif.*Disponible/ });
  await expect(link.locator('img')).toHaveJSProperty('naturalWidth', 208);
  await link.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(new RegExp('/campaign/' + worldId + '$'));

  const planet = page.locator('.campaign-world-heading .campaign-planet');
  const canvas = planet.locator('canvas');
  await expect(canvas).toBeVisible();
  await expect(canvas).toHaveJSProperty('width', 240);
  await canvas.dispatchEvent('contextlost');
  await expect(canvas).toBeHidden();
  await expect(planet.locator('img')).toBeVisible();
  await canvas.dispatchEvent('contextrestored');
  await expect(canvas).toBeVisible();

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(canvas).toBeHidden();
  await expect(planet.locator('img')).toBeVisible();
  await page.goBack();
  await expect(link).toBeVisible();
  await expect(page.locator('.campaign-planet canvas')).toHaveCount(0);
});

test('la fiche mobile conserve le portrait sans demander un atlas', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await usePlanetFixture(page);
  const atlases: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.endsWith('-atlas.webp')) {
      atlases.push(request.url());
    }
  });
  await page.goto('/campaign/' + worldId);
  const planet = page.locator('.campaign-world-heading .campaign-planet');
  await expect(planet.locator('img')).toBeVisible();
  await expect(planet.locator('img')).toHaveJSProperty('naturalWidth', 640);
  await expect(planet.locator('canvas')).toBeHidden();
  expect(atlases).toEqual([]);
});
