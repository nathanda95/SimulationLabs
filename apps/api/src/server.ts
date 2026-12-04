import {
  bindOfficialProjects,
  loadSimulationBindings,
} from './simulations/workshop.ts';
import { loadEditorial } from './content/editorial.ts';
import { loadCatalog } from './progression/catalog.ts';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { createApp } from './app.ts';
import { assertProductionConfig } from './production-config.ts';

if (process.env.NODE_ENV === 'production') assertProductionConfig(process.env);

const pool = process.env.PGDATABASE ? new Pool() : undefined;
const catalog =
  pool && process.env.CATALOG_MODE
    ? await loadCatalog(
        process.env.CATALOG_MODE,
        process.env.CATALOG_PATH || undefined,
      )
    : undefined;
const {
  GITHUB_APP_CLIENT_ID,
  GITHUB_APP_CLIENT_SECRET,
  GITHUB_APP_INSTALLATION_ID,
  GITHUB_APP_REPOSITORY_ID,
} = process.env;
const github =
  GITHUB_APP_CLIENT_ID &&
  GITHUB_APP_CLIENT_SECRET &&
  /^[1-9]\d*$/.test(GITHUB_APP_INSTALLATION_ID ?? '') &&
  /^[1-9]\d*$/.test(GITHUB_APP_REPOSITORY_ID ?? '')
    ? {
        clientId: GITHUB_APP_CLIENT_ID,
        clientSecret: GITHUB_APP_CLIENT_SECRET,
        installationId: GITHUB_APP_INSTALLATION_ID!,
        repositoryId: GITHUB_APP_REPOSITORY_ID!,
      }
    : undefined;
const app = createApp(
  pool
    ? {
        db: drizzle(pool),
        catalog,
        github,
        editorial:
          catalog && process.env.EDITORIAL_ROOT
            ? await loadEditorial(catalog, process.env.EDITORIAL_ROOT)
            : undefined,
        simulations:
          process.env.SIMULATION_ASSET_ORIGIN &&
          process.env.SIMULATION_STORAGE_ROOT
            ? {
                root: process.env.SIMULATION_STORAGE_ROOT,
                assetsOrigin: process.env.SIMULATION_ASSET_ORIGIN,
              }
            : undefined,
        simulationBindings: bindOfficialProjects(
          await loadSimulationBindings(process.env.SIMULATION_BINDINGS_PATH),
          process.env.SIMULATION_PROJECT_OWNER_ID,
          catalog,
        ),
        origin: process.env.AUTH_ORIGIN ?? 'http://127.0.0.1:5173',
        secureCookies: process.env.AUTH_COOKIE_SECURE !== 'false',
      }
    : undefined,
);
if (pool) app.addHook('onClose', async () => pool.end());

try {
  const address = await app.listen({
    host: process.env.API_HOST ?? '127.0.0.1',
    port: 3001,
  });
  console.info(`API disponible sur ${address}`);
} catch (error) {
  console.error(error);
  process.exitCode = 1;
}
