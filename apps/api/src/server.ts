import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { createApp } from './app.ts';

const pool = process.env.PGDATABASE ? new Pool() : undefined;
const app = createApp(
  pool
    ? {
        db: drizzle(pool),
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
