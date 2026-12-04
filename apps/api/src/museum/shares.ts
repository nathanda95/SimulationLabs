import { readMuseumCapture } from './capture.ts';
import { createHash, randomBytes } from 'node:crypto';
import { and, desc, eq, gt, isNull, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type {
  FastifyInstance,
  FastifyReply,
  preHandlerAsyncHookHandler,
} from 'fastify';
import { z } from 'zod';
import { museumItems, museumShares, museumVersions } from '../db/schema.ts';
import {
  findSimulation,
  openSimulationFile,
  simulationAssetPath,
} from '../simulations/routes.ts';
import { parseMuseumArtifact } from './artifact.ts';
import { renderSharePage } from './share-page.ts';

const idSchema = z.strictObject({ itemId: z.uuid() });
const versionSchema = z.strictObject({ versionId: z.uuid() });
const shareIdSchema = idSchema.extend({ shareId: z.uuid() });
const tokenSchema = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
});
const assetSchema = tokenSchema.extend({ '*': simulationAssetPath });
const hash = (token: string) =>
  createHash('sha256').update(token).digest('hex');
const missing = { error: 'Pièce ou partage introuvable.' };
const duration = 7 * 24 * 60 * 60 * 1000;

export function registerMuseumShares(
  app: FastifyInstance,
  db: NodePgDatabase,
  requireUser: preHandlerAsyncHookHandler,
  requireOrigin: preHandlerAsyncHookHandler,
  appOrigin: string,
  assets: { root: string; assetsOrigin: string } | undefined,
  canRead: (userId: string, projectId: string, commit: string) => boolean,
) {
  const write = {
    preHandler: [requireUser, requireOrigin],
    bodyLimit: 1024,
    config: { rateLimit: { max: 20, timeWindow: '1 minute' } },
  };
  const path = '/api/museum/items/:itemId/shares';
  function owned(itemId: string, userId: string) {
    return and(
      eq(museumItems.id, itemId),
      eq(museumItems.userId, userId),
      eq(museumItems.visibility, 'private'),
    );
  }
  function live() {
    return and(
      isNull(museumShares.revokedAt),
      gt(museumShares.expiresAt, sql`now()`),
    );
  }
  const visible = {
    id: museumShares.id,
    versionId: museumShares.versionId,
    createdAt: museumShares.createdAt,
    expiresAt: museumShares.expiresAt,
  };

  app.get(path, { preHandler: requireUser }, async (request, reply) => {
    const input = idSchema.safeParse(request.params);
    if (!input.success) return reply.code(400).send(missing);
    const owner = owned(input.data.itemId, request.sessionUser!.id);
    const [item] = await db
      .select({ id: museumItems.id })
      .from(museumItems)
      .where(owner);
    if (!item) return reply.code(404).send(missing);
    return db
      .select(visible)
      .from(museumShares)
      .where(and(eq(museumShares.itemId, item.id), live()))
      .orderBy(desc(museumShares.createdAt), desc(museumShares.id));
  });

  app.post(path, write, async (request, reply) => {
    const input = idSchema.safeParse(request.params);
    const payload = versionSchema.safeParse(request.body);
    if (!input.success || !payload.success)
      return reply.code(400).send(missing);
    const { itemId } = input.data;
    const { versionId } = payload.data;
    const owner = owned(itemId, request.sessionUser!.id);
    const token = randomBytes(32).toString('base64url');
    const share = await db.transaction(async (tx) => {
      const [item] = await tx
        .select({ id: museumItems.id })
        .from(museumItems)
        .where(owner)
        .for('update');
      if (!item) return undefined;
      const [version] = await tx
        .select({
          id: museumVersions.id,
          artifactRef: museumVersions.artifactRef,
        })
        .from(museumVersions)
        .where(
          and(
            eq(museumVersions.itemId, itemId),
            eq(museumVersions.id, versionId),
          ),
        );
      if (!version) return undefined;
      const artifact = parseMuseumArtifact(version.artifactRef);
      if (
        artifact &&
        !canRead(request.sessionUser!.id, artifact.id, artifact.commit)
      )
        return undefined;
      const active = await tx
        .select({ id: museumShares.id })
        .from(museumShares)
        .where(and(eq(museumShares.itemId, itemId), live()))
        .limit(10);
      if (active.length >= 10) return null;
      const [created] = await tx
        .insert(museumShares)
        .values({
          itemId,
          versionId,
          tokenHash: hash(token),
          expiresAt: new Date(Date.now() + duration),
        })
        .returning(visible);
      return created;
    });
    if (share === null)
      return reply
        .code(409)
        .send({ error: 'Dix liens actifs maximum pour cette pièce.' });
    if (!share) return reply.code(404).send(missing);
    return reply.code(201).send({ ...share, url: `${appOrigin}/s/${token}` });
  });

  app.delete(`${path}/:shareId`, write, async (request, reply) => {
    const input = shareIdSchema.safeParse(request.params);
    if (!input.success) return reply.code(400).send(missing);
    const { itemId, shareId } = input.data;
    const owner = db
      .select({ id: museumItems.id })
      .from(museumItems)
      .where(owned(itemId, request.sessionUser!.id));
    const [revoked] = await db
      .update(museumShares)
      .set({ revokedAt: new Date() })
      .where(
        and(
          eq(museumShares.id, shareId),
          eq(museumShares.itemId, owner),
          live(),
        ),
      )
      .returning({ id: museumShares.id });
    return revoked ? reply.code(204).send() : reply.code(404).send(missing);
  });

  async function resolve(token: string) {
    const [share] = await db
      .select({
        preview: museumVersions.previewAsset,
        reference: museumVersions.artifactRef,
        metadata: museumVersions.metadataJson,
      })
      .from(museumShares)
      .innerJoin(
        museumVersions,
        and(
          eq(museumVersions.itemId, museumShares.itemId),
          eq(museumVersions.id, museumShares.versionId),
        ),
      )
      .where(and(eq(museumShares.tokenHash, hash(token)), live()));
    return share;
  }

  const pagePolicy = [
    "default-src 'none'",
    "style-src 'unsafe-inline'",
    'img-src data:',
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
    `frame-src ${assets?.assetsOrigin ?? "'none'"}`,
  ].join('; ');

  function publicHeaders(reply: FastifyReply) {
    return reply
      .header('Cache-Control', 'private, no-store')
      .header('Referrer-Policy', 'no-referrer')
      .header('X-Content-Type-Options', 'nosniff')
      .header('X-Robots-Tag', 'noindex, nofollow');
  }

  app.get('/s/:token', async (request, reply) => {
    const input = tokenSchema.safeParse(request.params);
    const share = input.success ? await resolve(input.data.token) : undefined;
    publicHeaders(reply)
      .header('Content-Security-Policy', pagePolicy)
      .type('text/html; charset=utf-8');
    if (!input.success || !share)
      return reply
        .code(404)
        .send(await renderSharePage('Partage indisponible'));
    const title =
      typeof share.metadata.title === 'string'
        ? share.metadata.title
        : 'Simulation partagée';
    const artifact = parseMuseumArtifact(share.reference);
    const version =
      artifact && assets
        ? (await findSimulation(assets.root, artifact.id))?.versions[
            artifact.commit
          ]
        : undefined;
    const frame =
      artifact && version?.digest === artifact.digest
        ? `${assets!.assetsOrigin}/s/${input.data.token}/files/${version.entrypoint}`
        : undefined;
    return renderSharePage(
      title,
      share.preview === 'orbit-preview',
      frame,
      readMuseumCapture(share.metadata),
    );
  });

  if (!assets) return;
  app.get('/s/:token/files/*', async (request, reply) => {
    const input = assetSchema.safeParse(request.params);
    if (!input.success) return reply.code(404).send();
    const { token, '*': file } = input.data;
    const share = await resolve(token);
    const artifact = share && parseMuseumArtifact(share.reference);
    if (!artifact) return reply.code(404).send();
    const resource = await openSimulationFile(
      assets.root,
      artifact.id,
      artifact.commit,
      file,
      artifact.digest,
    );
    if (!resource) return reply.code(404).send();

    const folder = `${assets.assetsOrigin}/s/${token}/files/`;
    const policy = [
      "default-src 'none'",
      `script-src ${folder} 'unsafe-inline' 'wasm-unsafe-eval'`,
      `style-src ${folder} 'unsafe-inline'`,
      `connect-src ${folder}`,
      `img-src ${folder} data:`,
      `font-src ${folder}`,
      `media-src ${folder}`,
      "base-uri 'none'",
      "form-action 'none'",
      `frame-ancestors ${appOrigin}`,
      'sandbox allow-scripts',
    ].join('; ');
    publicHeaders(reply)
      .header('Content-Security-Policy', policy)
      .header('Vary', 'Origin');
    if (request.headers.origin === 'null')
      reply.header('Access-Control-Allow-Origin', 'null');
    return reply.type(resource.type).send(resource.stream);
  });
}
