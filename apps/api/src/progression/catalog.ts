import { readFile } from 'node:fs/promises';
import { createCatalogSchema } from '@simulation-academy/content-schema';

export async function loadCatalog(mode: string, path?: string) {
  if (mode !== 'fixture' && mode !== 'production') {
    throw new Error('CATALOG_MODE doit valoir fixture ou production.');
  }
  const file =
    path ?? new URL('../../../../content/campaign.json', import.meta.url);
  const input: unknown = JSON.parse(await readFile(file, 'utf8'));
  return createCatalogSchema(mode).parse(input);
}
