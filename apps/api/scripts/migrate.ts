import { Client } from 'pg';
import { migrateDatabase } from '../src/db/migrate.ts';

if (!process.env.PGDATABASE)
  throw new Error('Renseigner PGDATABASE avant de lancer les migrations.');

const client = new Client();
try {
  await client.connect();
  await migrateDatabase(client);
  console.info('Migrations PostgreSQL à jour.');
} finally {
  await client.end();
}
