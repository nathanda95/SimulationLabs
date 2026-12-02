import { createHash, randomBytes } from 'node:crypto';
import { and, eq, gt, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type {
  FastifyInstance,
  FastifyRequest,
  preHandlerAsyncHookHandler,
} from 'fastify';
import { z } from 'zod';
import {
  githubAuthorizations,
  githubConnections,
  users,
} from '../db/schema.ts';

export const githubRepository = 'nathanda95/SimulationLabs';
const hash = (value: string) => createHash('sha256').update(value);
const challenge = () => randomBytes(32).toString('base64url');
const settings = '/settings';
const callback = z.object({
  state: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
  code: z.string().min(1).max(512).optional(),
});

export type GitHubConfig = {
  clientId: string;
  clientSecret: string;
  installationId: string;
  repositoryId: string;
};

export function registerGitHub(
  app: FastifyInstance,
  db: NodePgDatabase,
  origin: string,
  config: GitHubConfig | undefined,
  requireUser: preHandlerAsyncHookHandler,
  requireOrigin: preHandlerAsyncHookHandler,
  sessionFrom: (request: FastifyRequest) => string | undefined,
  fetchGitHub = fetch,
) {
  const security = [requireUser, requireOrigin];
  const redirectUri = new URL('/api/github/callback', origin).href;
  app.get(
    '/api/github/connection',
    { preHandler: requireUser },
    async (request) => {
      const [saved] = await db
        .select({ login: githubConnections.login })
        .from(githubConnections)
        .where(eq(githubConnections.userId, request.sessionUser!.id));
      return {
        available: Boolean(config),
        repository: githubRepository,
        login: saved?.login ?? null,
      };
    },
  );

  app.post(
    '/api/github/authorize',
    { preHandler: security },
    async (request, reply) => {
      if (!config)
        return reply.code(503).send({ error: 'GitHub est indisponible.' });
      const state = challenge();
      const verifier = challenge();
      const fields = {
        sessionHash: sessionFrom(request)!,
        stateHash: hash(state).digest('hex'),
        verifier,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      };
      await db
        .insert(githubAuthorizations)
        .values({ userId: request.sessionUser!.id, ...fields })
        .onConflictDoUpdate({
          target: githubAuthorizations.userId,
          set: fields,
        });
      const url = new URL('https://github.com/login/oauth/authorize');
      url.search = new URLSearchParams({
        client_id: config.clientId,
        redirect_uri: redirectUri,
        state,
        code_challenge: hash(verifier).digest('base64url'),
        code_challenge_method: 'S256',
      }).toString();
      return { url: url.href };
    },
  );

  app.get(
    '/api/github/callback',
    { preHandler: requireUser },
    async (request, reply) => {
      reply.header('Referrer-Policy', 'no-referrer');
      const input = callback.safeParse(request.query);
      const failed = () => reply.redirect(`${settings}?github=failed`, 303);
      if (!config || !input.success) return failed();
      const userId = request.sessionUser!.id;
      const stateWhere = and(
        eq(githubAuthorizations.userId, userId),
        eq(githubAuthorizations.sessionHash, sessionFrom(request)!),
        eq(
          githubAuthorizations.stateHash,
          hash(input.data.state).digest('hex'),
        ),
        gt(githubAuthorizations.expiresAt, sql`now()`),
      );
      const [pending] = await db
        .select()
        .from(githubAuthorizations)
        .where(stateWhere);
      if (!pending) return failed();
      if (!input.data.code) {
        await db.delete(githubAuthorizations).where(stateWhere);
        return failed();
      }
      try {
        const tokenResponse = await fetchGitHub(
          'https://github.com/login/oauth/access_token',
          {
            method: 'POST',
            headers: { Accept: 'application/json' },
            body: new URLSearchParams({
              client_id: config.clientId,
              client_secret: config.clientSecret,
              code: input.data.code,
              repository_id: config.repositoryId,
              redirect_uri: redirectUri,
              code_verifier: pending.verifier,
            }),
            redirect: 'error',
            signal: AbortSignal.timeout(8000),
          },
        );
        if (!tokenResponse.ok) throw new Error();
        const tokens = z
          .object({ access_token: z.string().min(1), scope: z.literal('') })
          .parse(await tokenResponse.json());
        const api = async (path: string) => {
          const response = await fetchGitHub(`https://api.github.com${path}`, {
            headers: {
              Authorization: `Bearer ${tokens.access_token}`,
              Accept: 'application/vnd.github+json',
              'X-GitHub-Api-Version': '2022-11-28',
            },
            redirect: 'error',
            signal: AbortSignal.timeout(8000),
          });
          if (!response.ok) throw new Error('GitHub indisponible.');
          return response.json();
        };
        const { installations } = z
          .object({
            installations: z.array(
              z.object({
                id: z.number().int().positive(),
                repository_selection: z.literal('selected'),
                permissions: z.strictObject({ metadata: z.literal('read') }),
              }),
            ),
          })
          .parse(await api('/user/installations?per_page=100'));
        if (
          !installations.some(({ id }) => String(id) === config.installationId)
        )
          throw new Error();
        const installation = z
          .object({
            total_count: z.literal(1),
            repositories: z
              .array(
                z.object({
                  full_name: z.string(),
                  id: z.number().int().positive(),
                }),
              )
              .length(1),
          })
          .parse(
            await api(
              `/user/installations/${config.installationId}/repositories`,
            ),
          );
        const repository = installation.repositories[0]!;
        if (
          repository.full_name.toLowerCase() !==
            githubRepository.toLowerCase() ||
          String(repository.id) !== config.repositoryId
        )
          throw new Error();
        const account = z
          .object({ id: z.number().int().positive(), login: z.string().min(1) })
          .parse(await api('/user'));
        const fields = {
          githubUserId: String(account.id),
          login: account.login,
        };
        const connected = await db.transaction(async (tx) => {
          await tx
            .select({ id: users.id })
            .from(users)
            .where(eq(users.id, userId))
            .for('update');
          const [consumed] = await tx
            .delete(githubAuthorizations)
            .where(stateWhere)
            .returning();
          if (!consumed) return false;
          await tx
            .insert(githubConnections)
            .values({ userId, ...fields })
            .onConflictDoUpdate({
              target: githubConnections.userId,
              set: fields,
            });
          return true;
        });
        if (!connected) return failed();
        return reply.redirect(`${settings}?github=connected`, 303);
      } catch {
        await db.delete(githubAuthorizations).where(stateWhere);
        return failed();
      }
    },
  );

  app.delete(
    '/api/github/connection',
    { preHandler: security },
    async (request, reply) => {
      const userId = request.sessionUser!.id;
      await db.transaction(async (tx) => {
        await tx
          .select({ id: users.id })
          .from(users)
          .where(eq(users.id, userId))
          .for('update');
        await tx
          .delete(githubAuthorizations)
          .where(eq(githubAuthorizations.userId, userId));
        await tx
          .delete(githubConnections)
          .where(eq(githubConnections.userId, userId));
      });
      return reply.code(204).send();
    },
  );
}
