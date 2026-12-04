import { registerMuseumShares } from '../museum/shares.ts';
import { registerBuildHistory } from '../simulations/build-history.ts';
import { z } from 'zod';
import { userRepository } from '../db/repository.ts';
import { registerCommitProofs } from '../github/proofs.ts';
import { registerGitHub } from '../github/routes.ts';
import type { GitHubConfig } from '../github/routes.ts';
import type { EditorialContent } from '../content/editorial.ts';
import {
  registerWorkshopSimulations,
  simulationAccess,
} from '../simulations/workshop.ts';
import type { SimulationBinding } from '../simulations/workshop.ts';
import { registerSimulations } from '../simulations/routes.ts';
import { registerMuseum } from '../museum/routes.ts';
import { registerNotes } from '../notes/routes.ts';
import type { Catalog } from '@simulation-academy/content-schema';
import { registerProgression } from '../progression/routes.ts';
import { createHash, randomBytes } from 'node:crypto';
import cookie from '@fastify/cookie';
import rateLimit from '@fastify/rate-limit';
import { and, eq, gt, lte, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { credentials, sessions, users } from '../db/schema.ts';
import { loginSchema } from './accounts.ts';
import { dummyPasswordHash, verifyPassword } from './password.ts';

const sessionSeconds = 7 * 24 * 60 * 60;
const hashToken = (token: string) =>
  createHash('sha256').update(token).digest('hex');
const publicUser = {
  id: users.id,
  email: users.email,
  displayName: users.displayName,
};
type SessionUser = { id: string; email: string; displayName: string };
declare module 'fastify' {
  interface FastifyRequest {
    sessionUser: SessionUser | null;
  }
}

export function registerAuth(
  app: FastifyInstance,
  options: {
    db: NodePgDatabase;
    origin: string;
    secureCookies: boolean;
    catalog?: Catalog;
    github?: GitHubConfig;
    githubFetch?: typeof fetch;
    editorial?: EditorialContent;
    simulations?: { root: string; assetsOrigin: string };
    simulationBindings?: readonly SimulationBinding[];
  },
) {
  const { db, origin, secureCookies } = options;
  const cookieName = secureCookies ? '__Host-sa_session' : 'sa_session';
  const cookieOptions = {
    httpOnly: true,
    secure: secureCookies,
    sameSite: 'lax',
    path: '/',
  } as const;

  function tokenFrom(request: FastifyRequest) {
    const token = request.cookies[cookieName];
    return token && /^[A-Za-z0-9_-]{43}$/.test(token)
      ? hashToken(token)
      : undefined;
  }

  async function requireUser(request: FastifyRequest, reply: FastifyReply) {
    const tokenHash = tokenFrom(request);
    if (tokenHash) {
      const [user] = await db
        .select(publicUser)
        .from(sessions)
        .innerJoin(users, eq(users.id, sessions.userId))
        .where(
          and(
            eq(sessions.tokenHash, tokenHash),
            gt(sessions.expiresAt, sql`now()`),
          ),
        );
      if (user) {
        request.sessionUser = user;
        return;
      }
    }
    return reply.code(401).send({ error: 'Authentification requise.' });
  }

  async function requireOrigin(request: FastifyRequest, reply: FastifyReply) {
    if (request.headers.origin !== origin) {
      return reply.code(403).send({ error: 'Origine refusée.' });
    }
  }

  void app.register(async (routes) => {
    await routes.register(cookie);
    await routes.register(rateLimit, { global: false });
    routes.decorateRequest('sessionUser', null);
    routes.addHook('onRequest', async (_request, reply) => {
      reply.header('Cache-Control', 'no-store');
    });
    routes.setErrorHandler((error, _request, reply) => {
      const status = (error as { statusCode?: number }).statusCode ?? 500;
      if (status === 429)
        return reply.code(429).send({ error: 'Trop de tentatives.' });
      if (status >= 400 && status < 500)
        return reply.code(status).send({ error: 'Requête invalide.' });
      return reply.code(500).send({ error: 'Erreur interne.' });
    });

    routes.post(
      '/api/login',
      {
        bodyLimit: 4096,
        preHandler: requireOrigin,
        config: { rateLimit: { max: 5, timeWindow: '1 minute' } },
      },
      async (request, reply) => {
        const input = loginSchema.safeParse(request.body);
        if (!input.success)
          return reply.code(400).send({ error: 'Requête invalide.' });

        const [account] = await db
          .select({ ...publicUser, passwordHash: credentials.passwordHash })
          .from(credentials)
          .innerJoin(users, eq(users.id, credentials.userId))
          .where(eq(users.email, input.data.email));
        const valid = await verifyPassword(
          input.data.password,
          account?.passwordHash ?? dummyPasswordHash,
        );
        if (!account || !valid)
          return reply.code(401).send({ error: 'Identifiants invalides.' });

        const token = randomBytes(32).toString('base64url');
        const previous = tokenFrom(request);
        await db.transaction(async (tx) => {
          await tx
            .delete(sessions)
            .where(
              and(
                eq(sessions.userId, account.id),
                lte(sessions.expiresAt, sql`now()`),
              ),
            );
          if (previous)
            await tx.delete(sessions).where(eq(sessions.tokenHash, previous));
          await tx.insert(sessions).values({
            tokenHash: hashToken(token),
            userId: account.id,
            expiresAt: new Date(Date.now() + sessionSeconds * 1000),
          });
        });
        return reply
          .setCookie(cookieName, token, {
            ...cookieOptions,
            maxAge: sessionSeconds,
          })
          .code(204)
          .send();
      },
    );

    routes.post(
      '/api/logout',
      {
        preHandler: requireOrigin,
      },
      async (request, reply) => {
        const tokenHash = tokenFrom(request);
        if (tokenHash)
          await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
        return reply.clearCookie(cookieName, cookieOptions).code(204).send();
      },
    );

    registerGitHub(
      routes,
      db,
      origin,
      options.github,
      requireUser,
      requireOrigin,
      tokenFrom,
      options.githubFetch,
    );
    const canReadSimulation = simulationAccess(
      options.simulationBindings ?? [],
      options.editorial,
    );
    if (options.simulations)
      registerSimulations(routes, requireUser, {
        ...options.simulations,
        appOrigin: origin,
        canRead: canReadSimulation,
      });
    registerNotes(routes, db, options.catalog, requireUser, requireOrigin);
    registerMuseumShares(
      routes,
      db,
      requireUser,
      requireOrigin,
      origin,
      options.simulations,
      canReadSimulation,
    );
    registerMuseum(
      routes,
      db,
      options.catalog,
      requireUser,
      requireOrigin,
      options.simulations?.root,
      canReadSimulation,
    );
    if (options.catalog) {
      registerBuildHistory(
        routes,
        db,
        requireUser,
        options.simulationBindings ?? [],
        options.simulations?.root,
        options.githubFetch,
      );
      registerWorkshopSimulations(
        routes,
        requireUser,
        options.catalog,
        options.editorial,
        options.simulations?.root,
        options.simulationBindings ?? [],
      );
      registerCommitProofs(
        routes,
        db,
        options.catalog,
        requireUser,
        requireOrigin,
        options.githubFetch,
      );
      registerProgression(
        routes,
        db,
        options.catalog,
        requireUser,
        requireOrigin,
        options.editorial,
      );
    }

    routes.post(
      '/api/me/reset-advancement',
      { preHandler: [requireUser, requireOrigin], bodyLimit: 256 },
      async (request, reply) => {
        if (
          !z
            .strictObject({ confirmation: z.literal('RESET') })
            .safeParse(request.body).success
        )
          return reply.code(400).send({ error: 'Confirmation requise.' });
        await db.transaction(async (tx) => {
          const repository = userRepository(tx, request.sessionUser!.id);
          await repository.lockOwner();
          await repository.resetAdvancement();
        });
        return reply.code(204).send();
      },
    );

    routes.get(
      '/api/me',
      { preHandler: requireUser },
      async (request) => request.sessionUser,
    );
  });
}
