import { catalogIdSchema } from '@simulation-academy/content-schema';
import { z } from 'zod';

export const museumArtifactSchema = z.strictObject({
  id: catalogIdSchema,
  commit: z.string().regex(/^[a-f0-9]{40}$/),
  digest: z.string().regex(/^sha256:[a-f0-9]{64}$/),
});

export function parseMuseumArtifact(reference: string | null) {
  const match = /^simulation:([^:]+):([^:]+):(sha256:.+)$/.exec(
    reference ?? '',
  );
  if (!match) return null;
  const parsed = museumArtifactSchema.safeParse({
    id: match[1],
    commit: match[2],
    digest: match[3],
  });
  return parsed.success ? parsed.data : null;
}
