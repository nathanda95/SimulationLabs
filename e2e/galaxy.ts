import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';

export async function exerciseGalaxy(page: Page, baseURL: string) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/campaign');
  const map = page.getByRole('region', { name: 'Carte galactique défilante' });
  await expect(
    map.getByRole('link', { name: /Monde fictif suivant Verrouillé/ }),
  ).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() =>
        Object.keys(localStorage).some(
          (key) =>
            key.startsWith('simulation-academy:galaxy:') &&
            (localStorage.getItem(key) ?? '').includes('fixture-world-next'),
        ),
      ),
    )
    .toBe(true);
  await expect(
    page.locator('[data-target="fixture-world-next"]'),
  ).toHaveAttribute('data-route', 'locked');
  const catalog = await (await page.request.get('/api/campaign')).json();
  for (const [path, checkedCriteria] of [
    ['/api/experiments/fixture-experiment-a/medals/bronze/claim', [0, 1]],
    ['/api/experiments/fixture-experiment-b/medals/bronze/claim', [0]],
    ['/api/bosses/fixture-boss/complete', [0]],
  ] as const) {
    const response = await page.request.post(path, {
      headers: { Origin: baseURL! },
      data: { catalogVersion: catalog.version, checkedCriteria },
    });
    expect(response.ok(), await response.text()).toBe(true);
  }
  await page.reload();
  await expect(
    page.locator('[data-target="fixture-world-next"]'),
  ).toHaveAttribute('data-route', 'open');
  await page.getByRole('button', { name: 'Découvrir la destination' }).click();
  const dialog = page.getByRole('dialog', { name: 'Monde fictif suivant' });
  await expect(dialog.getByText('Première découverte')).toBeVisible();
  await dialog.getByRole('link', { name: 'Passer la transition' }).click();
  await expect(page).toHaveURL(/\/campaign\/fixture-world-next$/);

  await page.goBack();
  await expect(
    page.getByRole('button', { name: 'Découvrir la destination' }),
  ).toHaveCount(0);
  await page
    .getByLabel('Destination', { exact: true })
    .selectOption('fixture-world-next');
  const replay = page.getByRole('button', { name: 'Revoir la découverte' });
  await replay.click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(replay).toBeFocused();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await replay.click();
  await expect(page).toHaveURL(/\/campaign\/fixture-world-next$/);
  await expect(dialog).toHaveCount(0);
}
