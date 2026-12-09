import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';

export async function exerciseGalaxy(page: Page, baseURL: string) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/campaign');
  const map = page.getByRole('region', { name: 'Carte galactique défilante' });
  const locked = { name: /Monde fictif suivant Verrouillé/ };
  await map.getByRole('button', locked).click();
  await expect(
    page.getByRole('link', { name: 'Ouvrir en orbite' }),
  ).toHaveCount(0);
  await expect(page).toHaveURL(/\/campaign$/);
  await page.getByRole('button', { name: 'Liste', exact: true }).click();
  await page
    .getByRole('list', { name: 'Liste des mondes' })
    .getByRole('button', locked)
    .press('Enter');
  await expect(page).toHaveURL(/\/campaign$/);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.goto('/campaign/fixture-world-next');
  await expect(page.getByText('Verrouillé', { exact: true })).toBeVisible();
  await expect(page.getByText(/Boss fictif/)).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Ouvrir l’atelier' }),
  ).toHaveCount(0);
  await page.goto('/lab/fixture-quest');
  await expect(page.getByRole('alert')).toHaveText(
    'Termine les prérequis pour ouvrir cet atelier.',
  );
  await page.goto('/campaign');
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
  await expect(
    page.getByRole('button', { name: 'Découvrir la destination' }),
  ).toBeVisible();
  const accessible = { name: /Monde fictif suivant Disponible/ };
  await map.getByRole('link', accessible).click();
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
  await page.getByRole('button', { name: 'Liste', exact: true }).click();
  const listLink = page
    .getByRole('list', { name: 'Liste des mondes' })
    .getByRole('link', accessible);
  await listLink.press('Enter');
  await expect(dialog.getByText('Voyage interplanétaire')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(listLink).toBeFocused();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await listLink.press('Enter');
  await expect(page).toHaveURL(/\/campaign\/fixture-world-next$/);
  await expect(dialog).toHaveCount(0);

  await page.goto('/quests');
  await page
    .getByRole('link', { name: 'Voir dans le système' })
    .first()
    .click();
  await expect(page).toHaveURL(/activity=fixture-quest#campaign-selection$/);
  await expect(
    page.getByRole('region', { name: 'Quête fictive', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Ouvrir l’atelier' }).click();
  await expect(page).toHaveURL(/\/lab\/fixture-quest$/);
  await page
    .getByRole('checkbox', { name: 'Confirmer l’état facultatif de recette.' })
    .check();
  await page.getByRole('button', { name: 'Valider la quête' }).click();
  const questReward = page.getByRole('dialog', { name: 'Quête terminée' });
  await expect(questReward.getByText('+40 XP')).toBeVisible();
  await questReward.getByRole('button', { name: 'Continuer' }).click();
  await page.reload();
  await expect(page.getByText('Quête terminée', { exact: true })).toBeVisible();
  await expect(questReward).toHaveCount(0);
  await page.getByRole('link', { name: '← Retour à la campagne' }).click();
  await expect(page).toHaveURL(/activity=fixture-quest#campaign-selection$/);
  await expect(
    page.getByRole('button', { name: 'Quête fictive Terminé', pressed: true }),
  ).toBeVisible();
}
