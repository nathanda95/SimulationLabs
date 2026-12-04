import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { exercisePublicShare } from './public-share';

async function login(page: Page, actor: 'a' | 'b') {
  await page.goto('/dashboard');
  await page.getByLabel('Courriel').fill(`e2e-${actor}@example.invalid`);
  await page.getByLabel('Mot de passe').fill(process.env.E2E_PASSWORD!);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(
    page.getByText('Catalogue fictif', { exact: true }),
  ).toBeVisible();
}

test('boucle du compte A et isolation du compte B', async ({
  page,
  browser,
  baseURL,
}, testInfo) => {
  if (!baseURL || !process.env.E2E_PASSWORD)
    throw new Error('Démarrer la recette avec pnpm test:e2e.');
  await login(page, 'a');
  await expect(
    page.getByText('Ton laboratoire est prêt pour ta première expérience.'),
  ).toBeVisible();
  await expect(page.getByText('0 XP', { exact: true })).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath('qg-premiere-visite.png'),
    fullPage: true,
  });

  await page.getByRole('link', { name: 'Campagne', exact: true }).click();
  await page.getByRole('link', { name: /Monde fictif Disponible/ }).click();
  await page
    .getByRole('button', { name: /Expérience fictive B Verrouillé/ })
    .click();
  await expect(
    page.getByRole('button', { name: 'Ouvrir l’atelier' }),
  ).toBeDisabled();
  await page
    .getByRole('button', { name: /Expérience fictive A Disponible/ })
    .click();
  await page.getByRole('button', { name: 'Ouvrir l’atelier' }).click();
  await expect(page).toHaveURL(/\/lab\/fixture-experiment-a$/);

  await page.getByRole('link', { name: 'QG', exact: true }).click();
  await page.getByRole('link', { name: /Reprendre l’expérience/ }).click();
  await expect(page).toHaveURL(/\/lab\/fixture-experiment-a$/);
  await page.getByRole('tab', { name: 'Simulation' }).click();
  await page.getByRole('button', { name: 'Démarrer', exact: true }).click();
  const elapsed = page.locator('.orbit-metrics dd').first();
  await expect(elapsed).not.toHaveText('0,00 s');
  await page.getByRole('button', { name: 'Pause', exact: true }).click();

  await page.getByRole('tab', { name: 'Carnet' }).click();
  await page
    .getByLabel('Titre', { exact: true })
    .fill('Observation fictive E2E');
  await page
    .getByLabel('Observation en Markdown')
    .fill('**Signal de recette E2E**');
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await expect(page.getByText('Enregistré', { exact: true })).toBeVisible();
  const noteList = await page.request.get('/api/notes');
  expect(noteList.ok()).toBe(true);
  const [note] = await noteList.json();
  expect(note.title).toBe('Observation fictive E2E');

  const boxes = page.getByRole('checkbox');
  await boxes.first().check();
  await expect(
    page.getByRole('button', { name: 'Valider le Bronze' }),
  ).toBeDisabled();
  await boxes.nth(1).check();
  await page.getByRole('button', { name: 'Valider le Bronze' }).click();
  const reward = page.getByRole('dialog', { name: 'Médaille Bronze obtenue' });
  await expect(reward.getByText('+100 XP', { exact: true })).toBeVisible();
  await reward.getByRole('button', { name: 'Continuer' }).click();

  const catalog = await (await page.request.get('/api/campaign')).json();
  const claimPath = '/api/experiments/fixture-experiment-a/medals/bronze/claim';
  const claims = await Promise.all(
    [0, 1].map(() =>
      page.request.post(claimPath, {
        headers: { Origin: baseURL },
        data: { catalogVersion: catalog.version, checkedCriteria: [0, 1] },
      }),
    ),
  );
  for (const response of claims) {
    expect(response.ok()).toBe(true);
    expect(await response.json()).toMatchObject({ xpGained: 0, totalXp: 100 });
  }

  await page.getByRole('link', { name: 'Ajouter au musée' }).click();
  await page.getByLabel('Titre', { exact: true }).fill('Orbite fictive E2E');
  await page.getByRole('button', { name: 'Créer la pièce privée' }).click();
  await expect(
    page.getByRole('heading', { name: 'Orbite fictive E2E' }),
  ).toBeVisible();
  const detail = page.url();
  await page.reload();
  await expect(page.getByText('Privée', { exact: true })).toBeVisible();

  await page.getByRole('link', { name: 'QG', exact: true }).click();
  await expect(page.getByText('100 XP', { exact: true })).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Orbite fictive E2E' }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Dernière victoire' }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Expérience fictive B' }),
  ).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath('qg-apres-bronze.png'),
    fullPage: true,
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(page.getByText('100 XP', { exact: true })).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: testInfo.outputPath('qg-mobile.png'),
    fullPage: true,
  });

  const other = await browser.newContext({ baseURL });
  try {
    const b = await other.newPage();
    await login(b, 'b');
    await expect(b.getByText('0 XP', { exact: true })).toBeVisible();
    await expect(b.getByText('Ton musée est encore vide.')).toBeVisible();
    expect((await b.request.get('/api/notes')).ok()).toBe(true);
    expect(await (await b.request.get('/api/notes')).json()).toEqual([]);
    expect((await b.request.get(`/api/notes/${note.id}`)).status()).toBe(404);
    await b.goto('/achievements');
    await expect(
      b.getByText('Aucun succès débloqué pour le moment.'),
    ).toBeVisible();
    await b.getByRole('link', { name: 'Médailles' }).click();
    await expect(
      b.getByText('Obtenir la médaille Bronze.').first(),
    ).toBeVisible();
    await expect(b.locator('time')).toHaveCount(0);
    await b.goto(detail);
    await expect(b.getByText('Pièce introuvable.')).toBeVisible();
  } finally {
    await other.close();
  }

  const restored = await browser.newContext({ baseURL });
  try {
    const a = await restored.newPage();
    await login(a, 'a');
    await expect(a.getByText('100 XP', { exact: true })).toBeVisible();
    await a.getByRole('link', { name: 'Carnet', exact: true }).click();
    await expect(
      a.getByRole('button', { name: /Observation fictive E2E/ }),
    ).toBeVisible();
    await a.goto(detail);
    await expect(
      a.getByRole('heading', { name: 'Orbite fictive E2E' }),
    ).toBeVisible();
    await a.goto('/lab/fixture-experiment-a');
    await expect(a.getByText('Bronze obtenu', { exact: true })).toBeVisible();
    const silver = a.getByRole('button', { name: 'Valider le palier Argent' });
    const gold = a.getByRole('button', { name: 'Valider le palier Or' });
    const goldCriterion = a.getByRole('checkbox', {
      name: /marqueur fictif Or/,
    });
    await expect(goldCriterion).toBeDisabled();
    await a.getByRole('checkbox', { name: /marqueur fictif Argent/ }).check();
    await silver.click();
    await expect(a.getByRole('dialog')).toContainText('+50 XP');
    await a.keyboard.press('Escape');
    await goldCriterion.check();
    await gold.click();
    await expect(a.getByRole('dialog')).toContainText('+30 XP');
    await a.keyboard.press('Escape');
    await a.reload();
    for (const tier of ['Bronze', 'Argent', 'Or']) {
      await expect(
        a.getByText(`${tier} obtenu`, { exact: true }),
      ).toBeVisible();
    }
    await expect(a.getByText('180 XP cumulés')).toBeVisible();
    await a.screenshot({
      path: testInfo.outputPath('atelier-medailles.png'),
      fullPage: true,
    });
    await a.goto('/lab/fixture-experiment-b');
    await a
      .getByRole('checkbox', { name: /Confirmer l’état fictif B/ })
      .check();
    await a.getByRole('button', { name: 'Valider le Bronze' }).click();
    await a.getByRole('button', { name: 'Continuer' }).click();
    await a.goto('/lab/fixture-boss');
    await expect(a.getByText('Boss · Projet de synthèse')).toBeVisible();
    const completion = a.getByRole('button', { name: 'Valider la synthèse' });
    await expect(completion).toBeDisabled();
    await a
      .getByRole('checkbox', { name: 'Confirmer la fin du parcours fictif.' })
      .check();
    await completion.click();
    await expect(a.getByText('Synthèse validée · +250 XP')).toBeVisible();
    await a.screenshot({
      path: testInfo.outputPath('boss-synthese.png'),
      fullPage: true,
    });
    await a.reload();
    await expect(
      a.getByText('Synthèse validée', { exact: true }),
    ).toBeVisible();
    await a.goto('/lab/fixture-experiment-next');
    await expect(
      a.getByRole('button', { name: 'Valider le Bronze' }),
    ).toBeVisible();
    await a.goto('/quests');
    await expect(
      a.getByRole('heading', { name: 'Quêtes secondaires' }),
    ).toBeVisible();
    await expect(a.getByText('Plafond cumulé : 60 XP de quête.')).toBeVisible();
    await a.locator('a[href="/lab/fixture-quest"]').click();
    await a
      .getByRole('checkbox', {
        name: 'Confirmer l’état facultatif de recette.',
      })
      .check();
    await a.getByRole('button', { name: 'Valider la quête' }).click();
    await expect(a.getByText('Quête terminée · +40 XP')).toBeVisible();
    await a.reload();
    await expect(a.getByText('Quête terminée', { exact: true })).toBeVisible();
    await a.getByRole('link', { name: 'Retour aux quêtes' }).click();
    await expect(a.getByText('Terminé', { exact: true })).toBeVisible();
    await a.screenshot({
      path: testInfo.outputPath('quets-secondaires.png'),
      fullPage: true,
    });
    await a.goto('/achievements');
    await expect(a.getByText('Débloqué', { exact: true })).toHaveCount(2);
    await a.getByRole('link', { name: 'Compétences' }).click();
    await expect(a.getByText('Attestée', { exact: true })).toHaveCount(2);
    await a.getByRole('link', { name: 'Médailles' }).click();
    await expect(a.locator('time')).toHaveCount(4);
    await a.reload();
    await expect(a.locator('time')).toHaveCount(4);
    await expect(
      a.getByText('À obtenir', { exact: true }).first(),
    ).toBeVisible();
    await a.screenshot({
      path: testInfo.outputPath('salle-des-trophees.png'),
      fullPage: true,
    });
    await a.goto('/dashboard');
    await expect(a.getByText('570 XP', { exact: true })).toBeVisible();
  } finally {
    await restored.close();
  }
  await test.step('partage temporaire d’une version et révocation', async () => {
    await exercisePublicShare(page, browser, baseURL);
  });
});
