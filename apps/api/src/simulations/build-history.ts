import { and, eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { catalogIdSchema } from '@simulation-academy/content-schema';
import type { BuildAttempt, BuildHistory } from '@simulation-academy/domain';
import type { FastifyInstance, preHandlerAsyncHookHandler } from 'fastify';
import { z } from 'zod';
import { commitProofs } from '../db/schema.ts';
import { githubRepository } from '../github/routes.ts';
import { findSimulation } from './routes.ts';
import type { SimulationBinding } from './workshop.ts';

const runsSchema = z.object({
  workflow_runs: z.array(
    z.object({
      id: z.number().int().positive(),
      status: z.string(),
      head_branch: z.string().nullable().optional(),
      run_attempt: z.number().int().positive(),
      head_sha: z.string().regex(/^[a-f0-9]{40}$/),
      created_at: z.iso.datetime({ offset: true }),
    }),
  ),
});
const jobsSchema = z.object({
  jobs: z.array(
    z.object({
      name: z.string(),
      status: z.string(),
      conclusion: z.string().nullable(),
    }),
  ),
});
const jobName = /^([a-z0-9-]+) \/ (web|native) \((draft|ready|archived)\)$/;
const githubActions = `https://api.github.com/repos/${githubRepository}/actions`;
const recentRuns = 8;

function createBuildFeed(fetchGitHub: typeof fetch) {
  let cached: { expires: number; result: ReturnType<typeof load> } | undefined;

  const completed = new Map<string, z.infer<typeof jobsSchema>['jobs']>();
  async function get(path: string) {
    const response = await fetchGitHub(githubActions + path, {
      headers: {
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
      },
      redirect: 'error',
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) throw new Error();
    return response.json();
  }

  async function load() {
    const { workflow_runs: runs } = runsSchema.parse(
      await get(
        `/workflows/simulations.yml/runs?event=push&per_page=${recentRuns}`,
      ),
    );
    const recent = runs
      .filter(
        ({ head_branch }) =>
          head_branch == null ||
          head_branch === 'main' ||
          head_branch.startsWith('sim/'),
      )
      .slice(0, recentRuns);
    const keyOf = (run: (typeof recent)[number]) =>
      `${run.id}/${run.run_attempt}`;
    const current = new Set(recent.map(keyOf));
    for (const key of completed.keys()) {
      if (!current.has(key)) completed.delete(key);
    }
    const batches = await Promise.all(
      recent.map(async (run) => {
        const key = keyOf(run);
        const jobs =
          completed.get(key) ??
          jobsSchema.parse(
            await get(`/runs/${run.id}/jobs?filter=latest&per_page=100`),
          ).jobs;
        if (run.status === 'completed') completed.set(key, jobs);
        return jobs.flatMap((job) => {
          const match = jobName.exec(job.name);
          if (!match || job.conclusion === 'skipped') return [];
          const attempt: BuildAttempt = {
            runId: run.id,
            commit: run.head_sha,
            createdAt: run.created_at,
            target: match[2] === 'web' ? 'web' : 'native',
            state:
              job.status !== 'completed'
                ? 'running'
                : job.conclusion === 'success'
                  ? 'built'
                  : job.conclusion === 'cancelled'
                    ? 'cancelled'
                    : 'failed',
          };
          return [{ projectId: match[1]!, attempt }];
        });
      }),
    );
    return { available: true, attempts: batches.flat() };
  }

  return () => {
    const now = Date.now();
    if (cached && cached.expires > now) return cached.result;
    const result = load().catch(() => {
      if (cached?.result === result) cached.expires = Date.now() + 15_000;
      return { available: false, attempts: [] };
    });
    cached = { expires: now + 2 * 60_000, result };
    return result;
  };
}

export function registerBuildHistory(
  app: FastifyInstance,
  db: NodePgDatabase,
  requireUser: preHandlerAsyncHookHandler,
  bindings: readonly SimulationBinding[],
  root: string | undefined,
  fetchGitHub = fetch,
) {
  const feed = createBuildFeed(fetchGitHub);
  app.get(
    '/api/lab/:id/builds',
    { preHandler: requireUser },
    async (request, reply) => {
      const id = catalogIdSchema.safeParse(
        (request.params as { id: string }).id,
      );
      const userId = request.sessionUser!.id;
      const binding = id.success
        ? bindings.find(
            (value) =>
              value.userId === userId && value.experienceId === id.data,
          )
        : undefined;
      if (!binding) return reply.code(404).send();
      const projectId = binding.projectId;
      const [remote, installed, [proof]] = await Promise.all([
        feed(),
        root ? findSimulation(root, projectId) : undefined,
        db
          .select({ sha: commitProofs.sha })
          .from(commitProofs)
          .where(
            and(
              eq(commitProofs.userId, userId),
              eq(commitProofs.nodeId, binding.experienceId),
            ),
          ),
      ]);
      const result: BuildHistory = {
        projectId,
        ciAvailable: remote.available,
        latest: installed?.latest ?? null,
        versions: Object.values(installed?.versions ?? {})
          .map(({ commit, digest, publishedAt }) => ({
            commit,
            digest,
            publishedAt,
          }))
          .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)),
        attempts: remote.attempts
          .filter((entry) => entry.projectId === projectId)
          .map(({ attempt }) => attempt),
        proof: proof
          ? {
              commit: proof.sha,
              url: `https://github.com/${githubRepository}/commit/${proof.sha}`,
            }
          : null,
      };
      return result;
    },
  );
}
