/* global document, window */
import assert from 'node:assert/strict';
import process from 'node:process';
import { URL } from 'node:url';
import { chromium } from '@playwright/test';

const { fetch } = globalThis;
const app = process.env.SIMULATION_TEST_APP;
const assets = process.env.SIMULATION_TEST_ASSETS;
const email = process.env.SIMULATION_TEST_EMAIL;
let password = '';
process.stdin.setEncoding('utf8');
for await (const chunk of process.stdin) password += chunk;
if (!app || !assets || !email || !password)
  throw new Error(
    'Fournir les origines, le compte de recette et son mot de passe sur stdin.',
  );

assert.equal((await fetch(app + '/api/simulations')).status, 401);
assert.equal((await fetch(assets + '/api/simulations')).status, 404);
const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage();
  const login = await page.request.post(app + '/api/login', {
    headers: { origin: app },
    data: { email, password },
  });
  assert.equal(login.status(), 204);
  const registry = await page.request.get(app + '/api/simulations/demo-raylib');
  assert.equal(registry.status(), 200);
  const { latest, versions } = await registry.json();
  assert.equal(versions.length, 2);
  if (process.env.SIMULATION_TEST_LATEST)
    assert.equal(latest, process.env.SIMULATION_TEST_LATEST);
  assert(versions.some(({ commit }) => commit === latest));
  for (const { commit } of versions) {
    const launch = await page.request.get(
      app + '/api/simulations/demo-raylib/' + commit + '/launch',
    );
    assert.equal(launch.status(), 200);
    const { url } = await launch.json();
    assert.equal(new URL(url).origin, assets);
    const invalid = url.replace(/\.[a-f0-9]{64}\//, '.' + '0'.repeat(64) + '/');
    assert.equal((await fetch(invalid)).status, 403);
    assert.equal((await fetch(url.replace(assets, app))).status, 404);
    const entry = await fetch(url);
    assert.equal(entry.status, 200);
    assert(
      entry.headers
        .get('content-security-policy')
        .includes('frame-ancestors ' + app),
    );
    const wasm = await fetch(new URL('index.wasm', url));
    assert.equal(wasm.headers.get('content-type'), 'application/wasm');
    assert.equal(
      (await (await fetch(new URL('index.data', url))).text()).trim(),
      '58 212 235',
    );

    await page.goto(app + '/dashboard');
    const pending = page.waitForResponse(
      (response) => response.url().endsWith('/index.wasm') && response.ok(),
    );
    await page.evaluate((source) => {
      const frame = document.createElement('iframe');
      frame.sandbox = 'allow-scripts allow-same-origin';
      frame.src = source;
      frame.width = '1024';
      frame.height = '700';
      document.body.prepend(frame);
    }, url);
    await pending;
    const frame = page.frames().find((candidate) => candidate.url() === url);
    assert(frame);
    await frame.waitForFunction(
      () =>
        window.Module?.ctx && document.querySelector('canvas').width === 960,
    );
    const isolated = await frame.evaluate(async (platform) => {
      let parentBlocked = false;
      try {
        void window.parent.document;
      } catch {
        parentBlocked = true;
      }
      const apiBlocked = await window.fetch(platform + '/api/me').then(
        () => false,
        () => true,
      );
      return parentBlocked && apiBlocked;
    }, app);
    assert(
      isolated,
      'La simulation doit rester isolée du DOM et de l’API de la plateforme.',
    );
  }
  process.stdout.write(
    'Deux versions, WASM et ressources, iframe isolée et refus des accès non autorisés vérifiés.\n',
  );
} finally {
  await browser.close();
}
