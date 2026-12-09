import { log } from 'node:console';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { argv } from 'node:process';
import { URL } from 'node:url';

const manifest = JSON.parse(
  await readFile(new URL('./public-assets.json', import.meta.url), 'utf8'),
);
const root = argv[2];
if (!root) throw new Error('Dossier du build Showcase requis.');
const html = new Set([
  'index.html',
  '404.html',
  'demo/index.html',
  'etude-de-cas/index.html',
  'en/index.html',
  'en/case-study/index.html',
  'en/demo/index.html',
  'robots.txt',
  'sitemap.xml',
]);
const media = new Map([
  ['share/showcase.jpg', manifest.shareImage],
  ...Object.entries(manifest.illustrations).map(([id, hash]) => [
    id + '.webp',
    hash,
  ]),
  ...Object.entries(manifest.simulations).map(([id, { sha256 }]) => [
    id + '.wasm',
    sha256,
  ]),
]);

const privateMarker =
  /(?:simulation-lab|simulations)\.nathanda95\.fr|\/api\/(?:auth|me|login|campaign|progress|notes|museum|github|simulations)\b|(?:DATABASE_URL|PGPASSWORD|GITHUB_APP_CLIENT_SECRET)|postgres(?:ql)?:\/\/|(?:BEGIN [A-Z ]*PRIVATE KEY)|sourceMappingURL\s*=/i;

async function inspect(directory, prefix = '') {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = prefix + entry.name;
    const absolute = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (
        ![
          'assets',
          'demo',
          'etude-de-cas',
          'en',
          'en/case-study',
          'en/demo',
          'share',
        ].includes(path)
      )
        throw new Error(`Répertoire inattendu : ${path}`);
      await inspect(absolute, path + '/');
      continue;
    }
    const asset =
      /^assets\/([\w.-]+)-[\w-]{8}\.(css|js|woff2?|ttf|webp|wasm)$/.exec(path);
    if (!entry.isFile() || (!html.delete(path) && !asset && !media.has(path)))
      throw new Error(`Fichier non publiable : ${path}`);
    const bytes = await readFile(absolute);
    const extension = asset?.[2];
    if (extension === 'webp' || extension === 'wasm' || media.has(path)) {
      const key = asset ? `${asset[1]}.${extension}` : path;
      const expected = media.get(key);
      if (createHash('sha256').update(bytes).digest('hex') !== expected)
        throw new Error(`Média absent de la sélection approuvée : ${path}`);
      media.delete(key);
    } else if (
      ['html', 'css', 'js'].includes(extension ?? 'html') &&
      privateMarker.test(bytes.toString('utf8'))
    ) {
      throw new Error(`Marqueur privé ou sourcemap dans ${path}`);
    }
  }
}
await inspect(root);
if (html.size || media.size)
  throw new Error('Artefacts publics attendus manquants.');
log('Artefacts statiques et digests Showcase vérifiés.');
