import { fileURLToPath } from 'node:url';
import { readMigrationFiles } from 'drizzle-orm/migrator';
import { Client } from 'pg';

if (!process.env.PGDATABASE) throw new Error('PGDATABASE absent.');

const expected = readMigrationFiles({
  migrationsFolder: fileURLToPath(new URL('../../drizzle/', import.meta.url)),
});
const client = new Client({
  connectionTimeoutMillis: 2500,
  query_timeout: 2500,
});
try {
  const response = await fetch('http://127.0.0.1:3001/api/health', {
    signal: AbortSignal.timeout(2500),
  });
  if (!response.ok) throw new Error('API indisponible.');
  await client.connect();
  const { rows } = await client.query<{ hash: string; created_at: string }>(
    'SELECT hash, created_at FROM drizzle.__drizzle_migrations',
  );
  const applied = new Map(
    rows.map(({ hash, created_at }) => [Number(created_at), hash]),
  );
  if (
    applied.size !== expected.length ||
    expected.some(
      ({ folderMillis, hash }) => applied.get(folderMillis) !== hash,
    )
  )
    throw new Error('Le schéma ne correspond pas à cette version de l’API.');
} catch {
  console.error('API, PostgreSQL ou migrations indisponibles.');
  process.exitCode = 1;
} finally {
  await client.end();
}
