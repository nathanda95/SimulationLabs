import { appendFile, readFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import process from 'node:process';
import { URL } from 'node:url';
import { createRequire } from 'node:module';
import {
  catalogIdSchema,
  createCatalogSchema,
} from '../../packages/content-schema/src/index.ts';
import {
  affectsSimulations,
  changedPaths,
  selectBuilds,
  taggedProject,
} from './changes.mjs';
import { validateExperiences, validateProject } from './projects.mjs';

const { z } = createRequire(
  new URL('../../packages/content-schema/package.json', import.meta.url),
)('zod');
const identity = z.strictObject({
  id: catalogIdSchema,
  worldId: catalogIdSchema,
});
const identities = z
  .strictObject({
    version: z.string().regex(/^\d+\.\d+\.\d+$/),
    experiments: z.array(identity).min(1),
    bosses: z.array(identity),
  })
  .refine((catalog) => {
    const ids = [...catalog.experiments, ...catalog.bosses].map(({ id }) => id);
    return new Set(ids).size === ids.length;
  }, 'Identifiant de catalogue répété.');

const { values } = parseArgs({
  options: {
    before: { type: 'string' },
    head: { type: 'string' },
    pr: { type: 'boolean' },
    project: { type: 'string' },
    catalog: { type: 'string' },
    'catalog-identities': { type: 'string' },
    tag: { type: 'string' },
  },
});
const releaseProject = values.tag ? taggedProject(values.tag) : undefined;
const paths = releaseProject
  ? null
  : changedPaths({ ...values, pullRequest: values.pr });
let include = [];
if (values.project || affectsSimulations(paths)) {
  let catalog;
  if (values.catalog) {
    catalog = createCatalogSchema('production').parse(
      JSON.parse(await readFile(values.catalog, 'utf8')),
    );
  } else if (values['catalog-identities']) {
    const value = JSON.parse(
      await readFile(values['catalog-identities'], 'utf8'),
    );
    catalog = { ...identities.parse(value), mode: 'production' };
  }
  const experiences = await validateExperiences('experiences', catalog, {
    allowMissingCatalog: !releaseProject,
  });
  if (
    releaseProject &&
    !experiences.some(
      ({ id, status, build }) =>
        id === releaseProject && status === 'ready' && build.web,
    )
  )
    throw new Error(
      'Le tag doit désigner un projet personnel ready avec une cible Web.',
    );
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
    releaseProject ?? values.project,
  );
}
const matrix = JSON.stringify({ include });
const canPublish =
  Boolean(releaseProject) &&
  include.some(({ target, status }) => target === 'web' && status === 'ready');
if (process.env.GITHUB_OUTPUT)
  await appendFile(
    process.env.GITHUB_OUTPUT,
    `matrix=${matrix}\nhas_jobs=${include.length > 0}\ncan_publish=${canPublish}\n`,
  );
process.stdout.write(matrix + '\n');
