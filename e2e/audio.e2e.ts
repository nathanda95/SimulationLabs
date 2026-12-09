import { expect, test } from '@playwright/test';
import fixture from '../content/campaign.json' with { type: 'json' };

test('audio sur consentement, volumes persistants et pause hors visibilité', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const stats = { contexts: 0, started: 0, active: 0, delay: -1 };
    Object.assign(window, { audioStats: stats });
    let clickAt = performance.now();
    document.addEventListener(
      'click',
      () => {
        clickAt = performance.now();
      },
      true,
    );
    const BrowserAudio = window.AudioContext;
    window.AudioContext = class extends BrowserAudio {
      constructor() {
        super();
        stats.contexts++;
      }

      override createOscillator() {
        const node = super.createOscillator();
        const start = node.start.bind(node);
        const disconnect = node.disconnect.bind(node);
        let live = false;
        node.start = (when) => {
          stats.started++;
          stats.delay = performance.now() - clickAt;
          stats.active++;
          live = true;
          start(when);
        };
        node.disconnect = () => {
          if (live) {
            live = false;
            stats.active--;
          }
          disconnect();
        };
        return node;
      }
    };
  });

  await page.route('**/api/github/connection', (route) =>
    route.fulfill({ json: { available: false, repository: '', login: null } }),
  );
  await page.route('**/api/campaign', (route) =>
    route.fulfill({ json: fixture }),
  );
  await page.route('**/api/progress', (route) =>
    route.fulfill({ status: 401 }),
  );

  const stats = () =>
    page.evaluate(
      () =>
        (
          window as Window & {
            audioStats?: {
              contexts: number;
              started: number;
              active: number;
              delay: number;
            };
          }
        ).audioStats!,
    );

  await page.goto('/settings');
  const enable = page.getByRole('checkbox', { name: 'Activer le son' });
  const mute = page.getByRole('checkbox', { name: 'Mode silencieux' });
  const ambience = page.getByRole('checkbox', {
    name: 'Ambiance sur les cartes',
  });
  const preview = page.getByRole('button', { name: 'Écouter un effet' });
  await expect(enable).not.toBeChecked();
  await expect(preview).toBeDisabled();
  await page.getByRole('heading', { name: 'Son de la campagne' }).click();
  expect(await stats()).toMatchObject({ contexts: 0, started: 0 });

  await enable.check();
  await preview.click();
  await expect.poll(async () => (await stats()).started).toBe(2);
  await expect.poll(async () => (await stats()).active).toBe(0);
  expect((await stats()).delay).toBeLessThan(1000);

  const master = page.getByRole('slider', { name: 'Volume général' });
  const effects = page.getByRole('slider', { name: 'Volume des effets' });
  const atmosphere = page.getByRole('slider', { name: 'Volume de l’ambiance' });
  await master.press('Home');
  await expect(preview).toBeDisabled();
  await master.press('End');
  await effects.press('ArrowLeft');
  await atmosphere.press('ArrowRight');
  await ambience.check();
  await mute.check();
  await expect(preview).toBeDisabled();
  await page.reload();
  await expect(enable).toBeChecked();
  await expect(mute).toBeChecked();
  await expect(ambience).toBeChecked();
  await expect(master).toHaveValue('100');
  await expect(effects).toHaveValue('59');
  await expect(atmosphere).toHaveValue('26');
  expect(await stats()).toMatchObject({ contexts: 0, started: 0 });

  await mute.uncheck();
  await page.goto('/campaign');
  const chart = page.getByRole('button', { name: 'Carte', exact: true });
  await expect(chart).toBeVisible();
  expect(await stats()).toMatchObject({ contexts: 0, started: 0 });
  await chart.click();
  await expect.poll(async () => (await stats()).active).toBe(3);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect.poll(async () => (await stats()).active).toBe(0);
  await chart.click();
  expect(await stats()).toMatchObject({ started: 3, active: 0 });
});

test('un refus autoplay laisse les commandes accessibles sans lancer de son', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const BrowserAudio = window.AudioContext;
    window.AudioContext = class extends BrowserAudio {
      override get state(): AudioContextState {
        return 'suspended';
      }

      override async resume() {
        Object.assign(window, { audioResumeRejected: true });
        throw new DOMException('Audio bloqué', 'NotAllowedError');
      }

      override createOscillator() {
        Object.assign(window, { audioUnexpectedOscillator: true });
        return super.createOscillator();
      }
    };
  });

  await page.route('**/api/github/connection', (route) =>
    route.fulfill({ json: { available: false, repository: '', login: null } }),
  );
  await page.goto('/settings');
  await page.getByRole('checkbox', { name: 'Activer le son' }).check();
  await page.getByRole('button', { name: 'Écouter un effet' }).click();
  await expect(page.getByRole('heading', { name: 'Paramètres' })).toBeVisible();
  expect(
    await page.evaluate(() => ({
      rejected: Reflect.get(window, 'audioResumeRejected'),
      oscillator: Reflect.get(window, 'audioUnexpectedOscillator'),
    })),
  ).toEqual({ rejected: true, oscillator: undefined });
  await page.getByRole('checkbox', { name: 'Mode silencieux' }).check();
  await expect(
    page.getByRole('button', { name: 'Écouter un effet' }),
  ).toBeDisabled();
});
