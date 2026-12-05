import { expect, test } from '@playwright/test';
import { exerciseGalaxy } from './galaxy';

test.use({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });

test('parcours mobile et clavier du QG au Canvas', async ({
  page,
  baseURL,
}, info) => {
  const login = await page.request.post('/api/login', {
    headers: { Origin: baseURL! },
    data: {
      email: 'e2e-c@example.invalid',
      password: process.env.E2E_PASSWORD,
    },
  });
  expect(login.status()).toBe(204);

  async function audit() {
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(page.viewportSize()!.width);
    if (process.env.SA_AXE_JS) {
      await page.addScriptTag({ path: process.env.SA_AXE_JS });
      const violations = await page.evaluate(async () => {
        const { axe } = window as Window & {
          axe?: {
            run: (options: unknown) => Promise<{
              violations: { id: string; nodes: { target: unknown }[] }[];
            }>;
          };
        };
        return (
          await axe!.run({
            runOnly: {
              type: 'tag',
              values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
            },
          })
        ).violations.map(({ id, nodes }) => ({
          id,
          targets: nodes.map(({ target }) => target),
        }));
      });
      expect(violations).toEqual([]);
    }
  }

  await page.goto('/dashboard');
  await expect(page.getByRole('link', { name: 'Paramètres' })).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(
    page.getByRole('link', { name: 'Aller au contenu' }),
  ).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await expect(
    page.getByRole('button', { name: /Démarrer l’expérience/ }),
  ).toBeVisible();
  expect(
    await page.evaluate(() =>
      getComputedStyle(document.documentElement)
        .getPropertyValue('--sa-motion-fast')
        .trim(),
    ),
  ).toBe('0ms');
  await audit();
  await page
    .getByRole('link', { name: 'Campagne', exact: true })
    .press('Enter');
  await expect(
    page.getByRole('list', { name: 'Liste des mondes' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Carte', exact: true }).press('Enter');
  await expect(
    page.getByRole('region', { name: 'Carte galactique défilante' }),
  ).toBeVisible();
  await audit();
  await page.getByRole('button', { name: 'Liste', exact: true }).press('Enter');
  await page
    .getByRole('link', { name: /Monde fictif Disponible/ })
    .press('Enter');
  await expect(
    page.getByRole('list', { name: 'Liste des activités' }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: /Expérience fictive A Disponible/ })
    .press('Enter');
  await page
    .getByRole('link', { name: 'Voir le détail de l’activité' })
    .press('Enter');
  await expect(
    page.getByRole('heading', { name: 'Expérience fictive A' }),
  ).toBeFocused();
  await page.getByRole('button', { name: 'Ouvrir l’atelier' }).press('Enter');
  await page.getByRole('tab', { name: 'Mission' }).focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Simulation' })).toBeFocused();
  await page
    .getByRole('button', { name: 'Démarrer', exact: true })
    .press('Space');
  await page.getByRole('button', { name: 'Pause', exact: true }).press('Space');
  const radius = page.getByRole('slider', { name: 'Rayon' });
  await radius.press('ArrowRight');
  await expect(radius).toHaveAttribute('aria-valuetext', /unités$/);
  await page.getByRole('button', { name: 'Réinitialiser' }).press('Enter');
  await expect(page.getByText('0,00 s')).toBeVisible();
  await audit();
  await page.screenshot({
    path: info.outputPath('atelier-390.png'),
    fullPage: true,
  });
  await page.setViewportSize({ width: 320, height: 700 });
  await audit();
  await test.step('Découvrir un monde débloqué par la validation du boss', () =>
    exerciseGalaxy(page, baseURL!));
});
