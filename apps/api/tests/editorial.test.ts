import {
  cp,
  mkdtemp,
  readFile,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { createCatalogSchema } from '@simulation-academy/content-schema';
import { loadEditorial } from '../src/content/editorial.ts';

const fixture = fileURLToPath(
  new URL('../../../content/editorial-fixture/', import.meta.url),
);

test('le moteur refuse les chemins traversants, les liens symboliques externes et les images non déclarées', async () => {
  const temp = await mkdtemp(join(tmpdir(), 'sa-content-'));
  try {
    const directory = join(temp, 'content');
    await cp(fixture, directory, { recursive: true });
    const catalog = createCatalogSchema('fixture').parse(
      JSON.parse(await readFile(join(directory, 'catalog.json'), 'utf8')),
    );
    const published = join(directory, 'experiences', 'fixture-experiment-a');
    const metadata = join(published, 'metadata.json');
    const original = JSON.parse(await readFile(metadata, 'utf8'));
    expect((await loadEditorial(catalog, directory)).size).toBe(4);
    const releaseCatalog = structuredClone(catalog);
    for (const experience of releaseCatalog.experiments)
      delete experience.workshop;
    expect((await loadEditorial(releaseCatalog, directory, true)).size).toBe(4);
    await writeFile(join(published, 'unlisted.md'), 'Document non déclaré.');
    await expect(
      loadEditorial(releaseCatalog, directory, true),
    ).rejects.toThrow('non déclaré');
    await rm(join(published, 'unlisted.md'));
    await writeFile(
      metadata,
      JSON.stringify({ ...original, coursePath: '../course.md' }),
    );
    await expect(loadEditorial(catalog, directory)).rejects.toThrow();
    await writeFile(
      metadata,
      JSON.stringify({ ...original, coursePath: 'external.md' }),
    );
    const external = join(temp, 'outside.md');
    await writeFile(external, 'Hors du dossier');
    await symlink(external, join(published, 'external.md'));
    await expect(loadEditorial(catalog, directory)).rejects.toThrow(
      'hors dossier',
    );
    await writeFile(metadata, JSON.stringify(original));
    await writeFile(
      join(published, 'course.md'),
      '![Non déclarée](missing.png)',
    );
    await expect(loadEditorial(catalog, directory)).rejects.toThrow(
      'non déclarée',
    );
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
});
