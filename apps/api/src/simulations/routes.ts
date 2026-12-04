import { renderCaptureFrame } from './preview.ts';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { extname, join } from 'node:path';
import type { FastifyInstance, preHandlerAsyncHookHandler } from 'fastify';
import { z } from 'zod';
import { catalogIdSchema } from '@simulation-academy/content-schema';

const commitSchema = z.string().regex(/^[a-f0-9]{40}$/);
export const simulationAssetPath = z
  .string()
  .regex(/^[A-Za-z0-9_-][A-Za-z0-9_.-]*(?:\/[A-Za-z0-9_-][A-Za-z0-9_.-]*)*$/);
const versionSchema = z.object({
  commit: commitSchema,
  digest: z.string().regex(/^sha256:[a-f0-9]{64}$/),
  entrypoint: simulationAssetPath,
  publishedAt: z.iso.datetime({ offset: true }),
  worldId: catalogIdSchema,
  toolchain: z.string(),
  files: z.record(
    simulationAssetPath,
    z.object({ size: z.number().int().nonnegative() }),
  ),
});
const registrySchema = z.object({
  schemaVersion: z.literal(1),
  simulations: z.record(
    catalogIdSchema,
    z.object({
      latest: commitSchema,
      versions: z.record(commitSchema, versionSchema),
    }),
  ),
});
const location = z.object({ id: catalogIdSchema, commit: commitSchema });
const assetRequest = location.extend({
  token: z.string().regex(/^\d{10}\.[0-9a-f]{64}$/),
  '*': simulationAssetPath,
});
const types = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.mjs', 'text/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.json', 'application/json'],
  ['.wasm', 'application/wasm'],
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.webp', 'image/webp'],
  ['.svg', 'image/svg+xml'],
  ['.mp3', 'audio/mpeg'],
  ['.ogg', 'audio/ogg'],
  ['.wav', 'audio/wav'],
  ['.woff2', 'font/woff2'],
]);

function validateOrigin(value: string) {
  const url = new URL(value);
  if (
    value !== url.origin ||
    (url.protocol !== 'https:' &&
      !(url.protocol === 'http:' && url.hostname === '127.0.0.1'))
  )
    throw new Error('Origine canonique HTTPS ou boucle locale requise.');
  return url;
}

export async function loadSimulationRegistry(
  root: string,
): Promise<z.infer<typeof registrySchema>['simulations']> {
  try {
    return registrySchema.parse(
      JSON.parse(await readFile(join(root, 'registry.json'), 'utf8')),
    ).simulations;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return {};
    throw error;
  }
}

export async function findSimulation(root: string, id: string) {
  const simulations = await loadSimulationRegistry(root);
  return Object.hasOwn(simulations, id) ? simulations[id] : undefined;
}

export async function openSimulationFile(
  root: string,
  id: string,
  commit: string,
  file: string,
  expectedDigest?: string,
) {
  const version = (await findSimulation(root, id))?.versions[commit];
  if (
    !version ||
    !Object.hasOwn(version.files, file) ||
    (expectedDigest !== undefined && expectedDigest !== version.digest)
  )
    return;
  const path = join(root, id, commit, 'files', file);
  const info = await stat(path).catch(() => undefined);
  if (!info?.isFile() || info.size !== version.files[file]?.size) return;
  return {
    type: types.get(extname(file).toLowerCase()) ?? 'application/octet-stream',
    stream: createReadStream(path),
  };
}

export function registerSimulations(
  app: FastifyInstance,
  requireUser: preHandlerAsyncHookHandler,
  options: {
    root: string;
    assetsOrigin: string;
    appOrigin: string;
    canRead?: (userId: string, projectId: string, commit?: string) => boolean;
  },
) {
  const { root, appOrigin, assetsOrigin, canRead = () => true } = options;
  const platform = validateOrigin(appOrigin);
  const assets = validateOrigin(assetsOrigin);
  if (
    platform.origin === assets.origin ||
    platform.protocol !== assets.protocol ||
    (assets.protocol === 'https:' && assets.hostname === platform.hostname)
  )
    throw new Error('Les simulations exigent une origine dédiée.');
  const key = randomBytes(32);
  const sign = (id: string, commit: string, expiry: string) =>
    createHmac('sha256', key).update(`${id}/${commit}/${expiry}`).digest();

  app.get('/api/simulations', { preHandler: requireUser }, async (request) =>
    Object.entries(await loadSimulationRegistry(root))
      .filter(([id]) => canRead(request.sessionUser!.id, id))
      .map(([id, version]) => ({ id, latest: version.latest })),
  );
  app.get(
    '/api/simulations/:id',
    { preHandler: requireUser },
    async (request, reply) => {
      const id = catalogIdSchema.safeParse(
        (request.params as { id: string }).id,
      );
      const simulation = id.success
        ? await findSimulation(root, id.data)
        : undefined;
      const versions =
        simulation && id.success
          ? Object.values(simulation.versions).filter(({ commit }) =>
              canRead(request.sessionUser!.id, id.data, commit),
            )
          : [];
      if (!simulation || versions.length === 0)
        return reply.code(404).send({ error: 'Simulation indisponible.' });
      return {
        latest: versions.some(({ commit }) => commit === simulation.latest)
          ? simulation.latest
          : versions[0]!.commit,
        versions: versions.map(
          ({
            commit,
            digest,
            entrypoint,
            publishedAt,
            worldId,
            toolchain,
          }) => ({
            commit,
            digest,
            entrypoint,
            publishedAt,
            worldId,
            toolchain,
          }),
        ),
      };
    },
  );

  app.get(
    '/api/simulations/:id/:commit/launch',
    { preHandler: requireUser },
    async (request, reply) => {
      const input = location.safeParse(request.params);
      if (!input.success) return reply.code(404).send();
      const { id, commit } = input.data;
      if (!canRead(request.sessionUser!.id, id, commit))
        return reply.code(404).send();
      const version = (await findSimulation(root, id))?.versions[commit];
      const digest = (request.query as { digest?: unknown }).digest;
      if (!version || (digest !== undefined && digest !== version.digest))
        return reply.code(404).send();
      const expiry = String(Math.floor(Date.now() / 1000) + 600);
      const token = `${expiry}.${sign(id, commit, expiry).toString('hex')}`;
      return {
        url: `${assetsOrigin}/bundles/${id}/${commit}/${token}/${version.entrypoint}`,
      };
    },
  );

  const policy = [
    "default-src 'none'",
    "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
    "style-src 'self' 'unsafe-inline'",
    "connect-src 'self'",
    "img-src 'self' data:",
    "font-src 'self'",
    "media-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
    `frame-ancestors ${appOrigin}`,
    'sandbox allow-scripts allow-same-origin',
  ].join('; ');
  app.get('/bundles/:id/:commit/:token/*', async (request, reply) => {
    const input = assetRequest.safeParse(request.params);
    if (!input.success) return reply.code(404).send();
    const { id, commit, token, '*': file } = input.data;
    const [expiry, signature] = token.split('.') as [string, string];
    if (
      Number(expiry) <= Date.now() / 1000 ||
      !timingSafeEqual(Buffer.from(signature, 'hex'), sign(id, commit, expiry))
    )
      return reply.code(403).send();
    const resource = await openSimulationFile(root, id, commit, file);
    if (!resource) return reply.code(404).send();
    reply
      .header('Content-Security-Policy', policy)
      .header('Referrer-Policy', 'no-referrer')
      .header('X-Content-Type-Options', 'nosniff')
      .header('Cross-Origin-Resource-Policy', 'same-origin')
      .type(resource.type);
    if (
      (request.query as { capture?: unknown }).capture === '1' &&
      resource.type.startsWith('text/html')
    ) {
      const version = (await findSimulation(root, id))?.versions[commit];
      if (version?.entrypoint !== file) {
        resource.stream.destroy();
        return reply.code(404).send();
      }
      const frame = await renderCaptureFrame(resource.stream, appOrigin);
      return frame ?? reply.code(413).send();
    }
    return reply.send(resource.stream);
  });
}
