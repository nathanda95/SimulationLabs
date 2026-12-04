import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { Client } from 'pg';
import { loadCatalog } from '../progression/catalog.ts';
import { loadEditorial } from '../content/editorial.ts';
import {
  mappingSchema,
  planCatalogMigration,
} from '../content/catalog-migration.ts';

const { values } = parseArgs({
  options: {
    candidate: { type: 'string' },
    active: { type: 'string' },
    experience: { type: 'string' },
    mode: { type: 'string', default: 'production' },
    mapping: { type: 'string' },
    apply: { type: 'boolean' },
    'check-activation': { type: 'boolean' },
  },
});
const activePath = values.active ?? process.env.CATALOG_PATH;
const candidateRoot = values.candidate;
if (!activePath || !candidateRoot || !process.env.PGDATABASE)
  throw new Error(
    'Catalogue actif, racine candidate et connexion PostgreSQL requis.',
  );
if (values.apply && (!values.mapping || values['check-activation']))
  throw new Error(
    'Une application exige un fichier de correspondance et un mode distinct de la vérification.',
  );

const active = await loadCatalog(values.mode, activePath);
const candidate = await loadCatalog(
  values.mode,
  join(candidateRoot, 'catalog.json'),
);
const editorial = await loadEditorial(
  candidate,
  candidateRoot,
  values.mode === 'production',
);
const experience = values.experience
  ? editorial.get(values.experience)
  : undefined;
if (values.experience && !experience)
  throw new Error('Expérience absente du catalogue candidat.');
const mapping = values.mapping
  ? mappingSchema.parse(JSON.parse(await readFile(values.mapping, 'utf8')))
  : [];
const db = new Client();
await db.connect();
try {
  const impact = await planCatalogMigration(
    db,
    active,
    candidate,
    mapping,
    values.apply === true,
  );
  console.log(
    JSON.stringify(
      {
        ...impact,
        lesson: experience && {
          status: experience.status,
          documents: experience.lesson.documents,
          illustrations: experience.lesson.illustrations.map(
            ({ path, title, alt }) => ({ path, title, alt }),
          ),
        },
        preview: [...editorial].map(([id, value]) => ({
          id,
          status: value.status,
          documents: value.lesson.documents.map(({ title }) => title),
          illustrations: value.lesson.illustrations.length,
        })),
      },
      null,
      2,
    ),
  );
  if (values['check-activation'] && impact.blockers.length)
    process.exitCode = 1;
} finally {
  await db.end();
}
