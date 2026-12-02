import { join } from 'node:path';
import { loadCatalog } from '../progression/catalog.ts';
import { loadEditorial } from '../content/editorial.ts';

const [directory, mode = 'production'] = process.argv.slice(2);
if (!directory) throw new Error('Dossier éditorial requis.');
const catalog = await loadCatalog(mode, join(directory, 'catalog.json'));
const editorial = await loadEditorial(
  catalog,
  directory,
  mode === 'production',
);
console.log(`${editorial.size} expérience(s) éditoriale(s) validée(s).`);
