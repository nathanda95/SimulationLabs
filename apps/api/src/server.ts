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
const app = createApp(
  pool
    ? {
        db: drizzle(pool),
        catalog,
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
