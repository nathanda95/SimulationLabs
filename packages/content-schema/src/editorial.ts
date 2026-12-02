import { z } from 'zod';

const id = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const text = z.string().trim().min(1);
export const editorialPath = z
  .string()
  .regex(/^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.[a-zA-Z0-9]+$/);
const markdown = editorialPath.refine((path) => path.endsWith('.md'));
const image = editorialPath.refine((path) =>
  /\.(png|jpe?g|webp|gif)$/i.test(path),
);
const section = z.strictObject({ id, title: text, path: markdown });
export const editorialWorldSchema = z.strictObject({
  worldId: id,
  visual: z.strictObject({ asset: image, alt: text }).optional(),
  position: z.strictObject({ x: z.number(), y: z.number() }).optional(),
  skillIds: z.array(id),
});
export const editorialExperienceSchema = z
  .strictObject({
    experienceId: id,
    difficulty: z.enum(['introductory', 'intermediate', 'advanced']),
    publication: z.strictObject({
      status: z.enum(['announced', 'draft', 'published', 'archived']),
      publishedAt: z.iso.datetime().optional(),
      replacedBy: id.optional(),
    }),
    learningObjectives: z.array(text),
    hints: z.array(z.string().trim().min(1)).optional(),
    coursePath: markdown.optional(),
    briefPath: markdown.optional(),
    steps: z.array(section),
    optionalChallenges: z.array(section),
    skillIds: z.array(id),
    resources: z.array(
      z.strictObject({
        id,
        title: text,
        kind: z.enum(['illustration', 'reference', 'attachment']),
        path: editorialPath,
        alt: text.optional(),
      }),
    ),
    projectId: id.optional(),
    simulations: z.array(
      z.strictObject({
        projectId: id,
        commit: z
          .string()
          .regex(/^[a-f0-9]{40}$/)
          .optional(),
        preparation: z.enum(['planned', 'uncompiled']).optional(),
      }),
    ),
  })
  .superRefine((entry, context) => {
    if (entry.publication.status === 'published' && !entry.coursePath)
      context.addIssue({
        code: 'custom',
        path: ['coursePath'],
        message: 'Cours publié requis.',
      });
    for (const resource of entry.resources) {
      if (
        resource.kind === 'illustration' &&
        (!resource.alt || !image.safeParse(resource.path).success)
      )
        context.addIssue({
          code: 'custom',
          path: ['resources'],
          message: 'Illustration raster et texte alternatif requis.',
        });
    }
  });
export type PublicationStatus = z.infer<
  typeof editorialExperienceSchema
>['publication']['status'];
export type EditorialLesson = {
  documents: {
    id: string;
    title: string;
    markdown: string;
    tab?: 'cours' | 'mission' | 'defis';
  }[];
  illustrations: { path: string; title: string; alt: string; url: string }[];
  simulations: {
    projectId: string;
    commit?: string;
    preparation?: 'planned' | 'uncompiled';
  }[];
  learningObjectives: string[];
  hints?: string[];
};
