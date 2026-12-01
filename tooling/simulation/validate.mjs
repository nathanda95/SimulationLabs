import { readFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import process from 'node:process';
import { createCatalogSchema } from '../../packages/content-schema/src/index.ts';
import { validateExperiences, validateProject } from './projects.mjs';

try {
  const { values } = parseArgs({
    options: { catalog: { type: 'string' }, demo: { type: 'boolean' } },
  });
  const catalog = values.catalog
    ? createCatalogSchema('production').parse(
        JSON.parse(await readFile(values.catalog, 'utf8')),
      )
    : undefined;
  const projects = values.demo
    ? [await validateProject('templates/cpp-raylib')]
    : await validateExperiences('experiences', catalog);
  process.stdout.write(`${projects.length} manifeste(s) valide(s).\n`);
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
}
