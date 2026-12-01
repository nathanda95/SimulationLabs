import { z } from 'zod';
import { catalogIdSchema } from './index.ts';

const relativePath = z.string().refine(
  (value) =>
    !/[\\:]/.test(value) &&
    Array.from(value).every((character) => {
      const code = character.charCodeAt(0);
      return code >= 32 && code !== 127;
    }) &&
    value
      .split('/')
      .every((part) => part !== '' && part !== '.' && part !== '..'),
  'Chemin relatif attendu, sans segments vides, . ou ...',
);

export const simulationSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    id: catalogIdSchema,
    worldId: catalogIdSchema,
    name: z.string().trim().min(1),
    language: z.literal('cpp'),
    framework: z.literal('raylib'),
    status: z.enum(['draft', 'ready', 'archived']),
    build: z.strictObject({
      system: z.literal('cmake'),
      sourceDir: z.union([z.literal('.'), relativePath]),
      target: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_.+-]*$/),
      native: z.boolean(),
      web: z.boolean(),
      outputDir: relativePath.optional(),
      entrypoint: relativePath.regex(/\.html$/).optional(),
    }),
    assets: z.array(relativePath),
    sharedDependencies: z.array(catalogIdSchema),
  })
  .superRefine(({ build, status, assets, sharedDependencies }, ctx) => {
    if (status === 'ready' && !build.native && !build.web)
      ctx.addIssue({
        code: 'custom',
        path: ['build'],
        message: 'Une cible est requise.',
      });
    if (build.web && (!build.outputDir || !build.entrypoint))
      ctx.addIssue({
        code: 'custom',
        path: ['build'],
        message: 'Sortie et entrée Web requises.',
      });
    for (const [field, values] of Object.entries({
      assets,
      sharedDependencies,
    })) {
      if (new Set(values).size !== values.length)
        ctx.addIssue({ code: 'custom', path: [field], message: 'Doublon.' });
    }
  });
