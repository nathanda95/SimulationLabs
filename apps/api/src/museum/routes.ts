import { catalogIdSchema } from '@simulation-academy/content-schema';
import type { Catalog } from '@simulation-academy/content-schema';
import { computeProgress } from '@simulation-academy/domain';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type {
  FastifyInstance,
  FastifyRequest,
  preHandlerAsyncHookHandler,
} from 'fastify';
import { z } from 'zod';
import { userRepository } from '../db/repository.ts';
import { museumRepository } from './repository.ts';

const fields = z.strictObject({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(2000),
});
const create = fields.extend({
  description: fields.shape.description.default(''),
  experimentId: catalogIdSchema,
});
const edit = fields.partial().refine((value) => Object.keys(value).length > 0);
const identifier = z.strictObject({ id: z.uuid() });
const invalid = { error: 'Pièce ou identifiant invalide.' };
const missing = { error: 'Pièce introuvable.' };

export function registerMuseum(
  app: FastifyInstance,
  db: NodePgDatabase,
  catalog: Catalog | undefined,
  requireUser: preHandlerAsyncHookHandler,
  requireOrigin: preHandlerAsyncHookHandler,
) {
  const repository = (request: FastifyRequest) =>
    museumRepository(db, request.sessionUser!.id);
  const write = {
    preHandler: [requireUser, requireOrigin],
    bodyLimit: 16 * 1024,
  };
  app.get('/api/museum', { preHandler: requireUser }, async (request) =>
    repository(request).list(),
  );
  app.get(
    '/api/museum/items/:id',
    { preHandler: requireUser },
    async (request, reply) => {
      const params = identifier.safeParse(request.params);
      if (!params.success) return reply.code(400).send(invalid);
      const item = await repository(request).get(params.data.id);
      return item ?? reply.code(404).send(missing);
    },
  );

  app.post('/api/museum/items', write, async (request, reply) => {
    const body = create.safeParse(request.body);
    if (!body.success) return reply.code(400).send(invalid);
    const experiment = catalog?.experiments.find(
      ({ id }) => id === body.data.experimentId,
    );
    if (!catalog || !experiment)
      return reply.code(422).send({ error: 'Expérience inconnue.' });
    const userId = request.sessionUser!.id;
    const item = await db.transaction(async (tx) => {
      const progress = userRepository(tx, userId);
      const state = computeProgress(
        catalog,
        await progress.listProgress(),
        await progress.listMedals(),
      ).find(({ nodeId }) => nodeId === experiment.id);
      if (state?.status === 'locked') return null;
      return museumRepository(tx, userId).insert(
        body.data,
        experiment.workshop?.demo ?? null,
      );
    });
    if (!item)
      return reply.code(409).send({ error: 'Expérience verrouillée.' });
    return reply
      .code(201)
      .header('Location', `/api/museum/items/${item.id}`)
      .send(item);
  });

  app.patch('/api/museum/items/:id', write, async (request, reply) => {
    const params = identifier.safeParse(request.params);
    const body = edit.safeParse(request.body);
    if (!params.success || !body.success) return reply.code(400).send(invalid);
    const id = params.data.id;
    const userId = request.sessionUser!.id;
    const updated = await db.transaction(async (tx) => {
      const repo = museumRepository(tx, userId);
      return (await repo.update(id, body.data)) ? repo.get(id) : undefined;
    });
    return updated ?? reply.code(404).send(missing);
  });

  app.delete('/api/museum/items/:id', write, async (request, reply) => {
    const params = identifier.safeParse(request.params);
    if (!params.success) return reply.code(400).send(invalid);
    return (await repository(request).remove(params.data.id))
      ? reply.code(204).send()
      : reply.code(404).send(missing);
  });
}
