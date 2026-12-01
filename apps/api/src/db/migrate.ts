import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Client } from 'pg';

export async function migrateDatabase(client: Client) {
  // Lock the session before Drizzle reads its journal so two runners cannot race.
  await client.query('SELECT pg_advisory_lock(193576483, 5)');
  try {
    await migrate(drizzle(client), {
      migrationsFolder: fileURLToPath(
        new URL('../../drizzle/', import.meta.url),
      ),
    });
  } finally {
    await client.query('SELECT pg_advisory_unlock(193576483, 5)');
  }
}
