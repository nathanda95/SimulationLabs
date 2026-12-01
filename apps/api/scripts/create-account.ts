import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { createAccount } from '../src/auth/accounts.ts';

const [, , email, displayName] = process.argv;
const pool =
  process.env.PGDATABASE && email && displayName && !process.stdin.isTTY
    ? new Pool()
    : undefined;
if (!pool) {
  console.error(
    'Renseigner PGDATABASE, fournir le courriel et le nom, puis envoyer le mot de passe sur stdin.',
  );
  process.exitCode = 1;
} else {
  try {
    let password = '';
    process.stdin.setEncoding('utf8');
    for await (const chunk of process.stdin) {
      password += chunk;
      if (password.length > 258) throw new Error('Mot de passe trop long.');
    }
    await createAccount(drizzle(pool), {
      email,
      displayName,
      password: password.replace(/\r?\n$/, ''),
    });
    console.info('Compte local créé.');
  } catch {
    console.error(
      'Création du compte impossible. Vérifier les champs, la connexion et l’unicité du courriel.',
    );
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}
