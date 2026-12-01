import { z } from 'zod';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { credentials, users } from '../db/schema.ts';
import { hashPassword } from './password.ts';

const email = z.string().trim().toLowerCase().max(254).pipe(z.email());
const password = z.string().min(1).max(256);
export const loginSchema = z.strictObject({ email, password });
const accountSchema = loginSchema.extend({
  password: password.min(12),
  displayName: z.string().trim().min(1).max(100),
});

export async function createAccount(db: NodePgDatabase, input: unknown) {
  const { email, password, displayName } = accountSchema.parse(input);
  const passwordHash = await hashPassword(password);
  return db.transaction(async (tx) => {
    const [user] = await tx
      .insert(users)
      .values({ email, displayName })
      .returning({ id: users.id });
    if (!user) throw new Error('Insertion de compte incomplète.');
    await tx.insert(credentials).values({ userId: user.id, passwordHash });
    return user;
  });
}
