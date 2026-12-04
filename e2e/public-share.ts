import { expect } from '@playwright/test';
import type { Browser, Page } from '@playwright/test';

export async function exercisePublicShare(
  page: Page,
  browser: Browser,
  baseURL: string,
) {
  const title = 'Partage fictif <privé>';
  const artifact = process.env.SA_SHARE_FIXTURE
    ? JSON.parse(process.env.SA_SHARE_FIXTURE)
    : null;
  const creation = await page.request.post('/api/museum/items', {
    headers: { Origin: baseURL },
    data: {
      title,
      description: 'Description confidentielle fictive',
      experimentId: 'fixture-experiment-a',
      artifact,
    },
  });
  expect(creation.status()).toBe(201);
  const { id } = await creation.json();
  await page.goto(`/museum/${id}`);
  const expectsCapture = Boolean(
    artifact && process.env.SA_CAPTURE_FIXTURE === '1',
  );
  if (expectsCapture) {
    await page
      .getByRole('button', { name: 'Enregistrer', exact: true })
      .click();
    await expect(
      page.getByRole('img', { name: 'Capture de la simulation' }),
    ).toBeVisible();
  }
  await page.getByText('Partager une version', { exact: true }).click();
  await page.getByRole('button', { name: 'Créer un lien de partage' }).click();
  const link = page.getByLabel('Lien à partager');
  await expect(link).toHaveValue(/\/s\/[a-zA-Z0-9_-]{43}$/);
  const publicUrl = await link.inputValue();

  // A later edit must not change the shared snapshot.
  const updated = await page.request.patch(`/api/museum/items/${id}`, {
    headers: { Origin: baseURL },
    data: { title: 'Pièce fictive modifiée' },
  });
  expect(updated.status()).toBe(200);

  const firstVisitor = await browser.newContext();
  const secondVisitor = await browser.newContext();
  try {
    const first = await firstVisitor.newPage();
    const second = await secondVisitor.newPage();
    await first.goto(publicUrl);
    await expect(first.getByRole('heading', { name: title })).toBeVisible();
    await expect(
      first.getByText('Description confidentielle fictive'),
    ).toHaveCount(0);
    if (expectsCapture)
      await expect(
        first.getByRole('img', { name: 'Capture de la simulation' }),
      ).toBeVisible();
    await expect(first.getByRole('navigation')).toHaveCount(0);
    await expect(first.getByRole('link')).toHaveCount(0);
    expect((await first.request.get(`${baseURL}/api/museum`)).status()).toBe(
      401,
    );

    const player = first.frameLocator('iframe[title="Simulation partagée"]');
    if (artifact) {
      await second.goto(publicUrl);
      const peer = second.frameLocator('iframe[title="Simulation partagée"]');
      await expect(player.getByText('WASM chargé')).toBeVisible();
      await expect(player.getByText('Stockage isolé')).toBeVisible();
      await player.getByRole('slider').fill('13');
      await expect(player.getByText('13', { exact: true })).toBeVisible();
      await expect(peer.getByText('5', { exact: true })).toBeVisible();
      await first.reload();
      await expect(player.getByText('5', { exact: true })).toBeVisible();
    }
    const assetUrl = artifact
      ? await first.locator('iframe').getAttribute('src')
      : null;
    await page.getByRole('button', { name: 'Révoquer le lien' }).click();
    await expect(page.getByText('Lien révoqué.')).toBeVisible();
    expect((await first.reload())?.status()).toBe(404);
    await expect(
      first.getByRole('heading', { name: 'Partage indisponible' }),
    ).toBeVisible();
    if (assetUrl)
      expect((await second.request.get(assetUrl)).status()).toBe(404);
  } finally {
    await firstVisitor.close();
    await secondVisitor.close();
  }
}
