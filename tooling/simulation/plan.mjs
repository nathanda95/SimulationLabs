import { appendFile, readFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import process from 'node:process';
import { createCatalogSchema } from '../../packages/content-schema/src/index.ts';
import { affectsSimulations, changedPaths, selectBuilds } from './changes.mjs';
import { validateExperiences, validateProject } from './projects.mjs';

const { values } = parseArgs({
  options: {
    before: { type: 'string' },
    head: { type: 'string' },
    pr: { type: 'boolean' },
    project: { type: 'string' },
    catalog: { type: 'string' },
  },
});
const paths = changedPaths({ ...values, pullRequest: values.pr });
let include = [];
if (values.project || affectsSimulations(paths)) {
  const catalog = values.catalog
    ? createCatalogSchema('production').parse(
        JSON.parse(await readFile(values.catalog, 'utf8')),
      )
    : undefined;
  const experiences = await validateExperiences('experiences', catalog);
  const directory = 'templates/cpp-raylib';
  const demo = await validateProject(directory);
  if (experiences.some(({ id }) => id === demo.id))
    throw new Error('ID réservé à la démonstration.');
  include = selectBuilds(
    [
      ...experiences.map((project) => ({
        ...project,
        directory: `experiences/${project.worldId}/${project.id}`,
      })),
      { ...demo, demo: true, directory },
    ],
    paths,
    values.project,
  );
}
const matrix = JSON.stringify({ include });
const canPublish = include.some(
  ({ target, status }) => target === 'web' && status === 'ready',
);
if (process.env.GITHUB_OUTPUT)
  await appendFile(
    process.env.GITHUB_OUTPUT,
    `matrix=${matrix}\nhas_jobs=${include.length > 0}\ncan_publish=${canPublish}\n`,
  );
process.stdout.write(matrix + '\n');
