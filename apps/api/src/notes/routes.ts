import { catalogIdSchema } from '@simulation-academy/content-schema';
import type { Catalog } from '@simulation-academy/content-schema';
import { filterResearchNotes } from '@simulation-academy/domain';
import type { ResearchNote } from '@simulation-academy/domain';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type {
  FastifyInstance,
  FastifyRequest,
  preHandlerAsyncHookHandler,
} from 'fastify';
import { z } from 'zod';
import { userRepository } from '../db/repository.ts';
import type { researchNotes } from '../db/schema.ts';

const noteShape = z.strictObject({
  title: z.string().trim().min(1).max(120),
  bodyMd: z.string().max(20_000),
  experimentId: catalogIdSchema.nullable(),
});
const createNoteShape = noteShape.extend({
  bodyMd: noteShape.shape.bodyMd.default(''),
  experimentId: noteShape.shape.experimentId.default(null),
});
const patchShape = noteShape
  .partial()
  .refine((value) => Object.keys(value).length > 0);
const routeParams = z.strictObject({ id: z.uuid() });
const filters = z.strictObject({
  experimentId: catalogIdSchema.optional(),
  q: z.string().max(120).optional(),
});
const exportQuery = z.strictObject({ format: z.enum(['markdown', 'json']) });
const badRequest = { error: 'Note ou identifiant invalide.' };
const notFound = { error: 'Note introuvable.' };
const unknownExperiment = { error: 'Expérience inconnue.' };

function serializeNote({
  id,
  title,
  bodyMd,
  experimentId,
  updatedAt,
}: typeof researchNotes.$inferSelect): ResearchNote {
  return {
    id,
    title,
    bodyMd,
    experimentId,
    updatedAt: updatedAt.toISOString(),
  };
}

export function registerNotes(
  app: FastifyInstance,
  db: NodePgDatabase,
  catalog: Catalog | undefined,
  requireUser: preHandlerAsyncHookHandler,
  requireOrigin: preHandlerAsyncHookHandler,
) {
  const experiments = new Set(catalog?.experiments.map(({ id }) => id));
  const repository = (request: FastifyRequest) =>
    userRepository(db, request.sessionUser!.id);
  const write = {
    preHandler: [requireUser, requireOrigin],
    bodyLimit: 128 * 1024,
  };
  const validExperiment = (value: string | null | undefined) =>
    value == null || experiments.has(value);

  app.get('/api/notes', { preHandler: requireUser }, async (request, reply) => {
    const query = filters.safeParse(request.query);
    if (!query.success) return reply.code(400).send(badRequest);
    const notes = (
      await repository(request).listNotes(query.data.experimentId)
    ).map(serializeNote);
    return query.data.q ? filterResearchNotes(notes, query.data.q) : notes;
  });

  app.get(
    '/api/notes/export',
    { preHandler: requireUser },
    async (request, reply) => {
      const query = exportQuery.safeParse(request.query);
      if (!query.success)
        return reply.code(400).send({ error: 'Format d’export invalide.' });
      const notes = (await repository(request).listNotes()).map(serializeNote);
      const json = query.data.format === 'json';
      reply.header('Cache-Control', 'private, no-store');
      reply.header(
        'Content-Disposition',
        `attachment; filename="carnet-simulationlabs.${json ? 'json' : 'md'}"`,
      );
      if (json)
        return reply
          .type('application/json; charset=utf-8')
          .send({ schemaVersion: 1, notes });
      const markdown = notes.map((note) =>
        [
          `## ${note.title.replace(/[\r\n]+/g, ' ')}`,
          `Note : ${note.id}
Dernière modification : ${note.updatedAt}
Expérience : ${note.experimentId ?? '—'}`,
          note.bodyMd,
        ].join('\n\n'),
      );
      return reply
        .type('text/markdown; charset=utf-8')
        .send(
          ['# Carnet de recherche SimulationLabs', ...markdown].join(
            '\n\n---\n\n',
          ) + '\n',
        );
    },
  );

  app.get(
    '/api/notes/:id',
    { preHandler: requireUser },
    async (request, reply) => {
      const params = routeParams.safeParse(request.params);
      if (!params.success) return reply.code(400).send(badRequest);
      const note = await repository(request).getNote(params.data.id);
      return note ? serializeNote(note) : reply.code(404).send(notFound);
    },
  );

  app.post('/api/notes', write, async (request, reply) => {
    const input = createNoteShape.safeParse(request.body);
    if (!input.success) return reply.code(400).send(badRequest);
    if (!validExperiment(input.data.experimentId))
      return reply.code(422).send(unknownExperiment);
    const note = await repository(request).createNote(input.data);
    return reply
      .code(201)
      .header('Location', `/api/notes/${note.id}`)
      .send(serializeNote(note));
  });

  app.patch('/api/notes/:id', write, async (request, reply) => {
    const params = routeParams.safeParse(request.params);
    const input = patchShape.safeParse(request.body);
    if (!params.success || !input.success)
      return reply.code(400).send(badRequest);
    if (!validExperiment(input.data.experimentId))
      return reply.code(422).send(unknownExperiment);
    const note = await repository(request).updateNote(
      params.data.id,
      input.data,
    );
    return note ? serializeNote(note) : reply.code(404).send(notFound);
  });

  app.delete('/api/notes/:id', write, async (request, reply) => {
    const params = routeParams.safeParse(request.params);
    if (!params.success) return reply.code(400).send(badRequest);
    return (await repository(request).deleteNote(params.data.id))
      ? reply.code(204).send()
      : reply.code(404).send(notFound);
  });
}
