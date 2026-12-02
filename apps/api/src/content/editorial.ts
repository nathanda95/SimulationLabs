import { unified } from 'unified';
import remarkParse from 'remark-parse';
import { lstat, readFile, readdir, realpath } from 'node:fs/promises';
import { join, relative, isAbsolute, sep } from 'node:path';
import {
  editorialExperienceSchema,
  editorialPath,
  editorialWorldSchema,
} from '@simulation-academy/content-schema/editorial';
import type { Catalog } from '@simulation-academy/content-schema';
import type {
  EditorialLesson,
  PublicationStatus,
} from '@simulation-academy/content-schema/editorial';

type Asset = { file: string; mime: string };
export type EditorialContent = Map<
  string,
  {
    status: PublicationStatus;
    lesson: EditorialLesson;
    assets: Map<string, Asset>;
  }
>;
const rasterTypes: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
};

async function safeFile(root: string, name: string) {
  editorialPath.parse(name);
  const target = await realpath(join(root, name));
  const child = relative(root, target);
  if (
    !child ||
    isAbsolute(child) ||
    child === '..' ||
    child.startsWith(`..${sep}`)
  )
    throw new Error(`Ressource hors dossier : ${name}`);
  const stat = await lstat(target);
  if (!stat.isFile() || stat.size > 10 * 1024 * 1024)
    throw new Error(`Ressource invalide : ${name}`);
  return target;
}

type MarkdownNode = {
  type: string;
  children?: MarkdownNode[];
  url?: string;
  identifier?: string;
};

function validateMarkdown(
  source: string,
  illustrations: EditorialLesson['illustrations'],
) {
  const definitions = new Map<string, string>();
  const images: MarkdownNode[] = [];
  function visit(node: MarkdownNode) {
    if (node.type === 'html')
      throw new Error('HTML brut interdit dans un cours.');
    if (
      node.type === 'definition' &&
      node.identifier &&
      node.url &&
      !definitions.has(node.identifier)
    )
      definitions.set(node.identifier, node.url);
    if (node.type === 'image' || node.type === 'imageReference')
      images.push(node);
    node.children?.forEach(visit);
  }
  visit(unified().use(remarkParse).parse(source));
  for (const image of images) {
    const target = image.url ?? definitions.get(image.identifier ?? '');
    if (!illustrations.some(({ path }) => path === target))
      throw new Error(
        `Illustration Markdown non déclarée : ${target ?? image.identifier}.`,
      );
  }
}

export async function loadEditorial(
  catalog: Catalog,
  directory: string,
  release = false,
): Promise<EditorialContent> {
  const root = await realpath(directory);
  const result: EditorialContent = new Map();
  const ids = new Set(catalog.experiments.map(({ id }) => id));
  const projects = new Set(
    [...catalog.experiments, ...catalog.bosses].map(({ id }) => id),
  );
  const skills = new Set(catalog.skills?.map(({ id }) => id));
  const checkedSkills = (skillIds: string[]) => {
    if (
      new Set(skillIds).size !== skillIds.length ||
      skillIds.some((id) => !skills.has(id))
    )
      throw new Error('Référence de compétence invalide.');
  };
  const collections = await readdir(root, { withFileTypes: true });
  for (const collection of collections) {
    if (collection.name !== 'worlds' && collection.name !== 'experiences') {
      if (
        release &&
        (collection.name !== 'catalog.json' || !collection.isFile())
      )
        throw new Error('Fichier inattendu à la racine éditoriale.');
      continue;
    }
    if (!collection.isDirectory())
      throw new Error('Dossier éditorial invalide.');
    for (const entry of await readdir(join(root, collection.name), {
      withFileTypes: true,
    })) {
      if (!entry.isDirectory()) throw new Error('Entrée éditoriale invalide.');
      const entryRoot = join(root, collection.name, entry.name);
      const input: unknown = JSON.parse(
        await readFile(await safeFile(entryRoot, 'metadata.json'), 'utf8'),
      );
      if (collection.name === 'worlds') {
        const world = editorialWorldSchema.parse(input);
        if (
          world.worldId !== entry.name ||
          !catalog.worlds.some(({ id }) => id === world.worldId)
        )
          throw new Error('Monde éditorial inconnu.');
        checkedSkills(world.skillIds);
        if (world.visual) await safeFile(entryRoot, world.visual.asset);
        if (release) {
          for (const file of await readdir(entryRoot, {
            recursive: true,
            withFileTypes: true,
          })) {
            if (
              !file.isDirectory() &&
              (!file.isFile() ||
                !['metadata.json', world.visual?.asset].includes(
                  relative(entryRoot, join(file.parentPath, file.name)),
                ))
            )
              throw new Error('Fichier de monde non déclaré.');
          }
        }
        continue;
      }
      const metadata = editorialExperienceSchema.parse(input);
      const id = metadata.experienceId;
      if (entry.name !== id || !ids.has(id))
        throw new Error('Expérience éditoriale inconnue.');
      checkedSkills(metadata.skillIds);
      const replacement = metadata.publication.replacedBy;
      if (replacement && (replacement === id || !ids.has(replacement)))
        throw new Error('Remplacement invalide.');
      if (
        (metadata.projectId && !projects.has(metadata.projectId)) ||
        metadata.simulations.some(({ projectId }) => !projects.has(projectId))
      )
        throw new Error('Référence de projet inconnue.');
      const sections = [
        ...(metadata.coursePath
          ? [
              {
                id: 'course',
                title: 'Cours',
                path: metadata.coursePath,
                tab: 'cours' as const,
              },
            ]
          : []),
        ...(metadata.briefPath
          ? [
              {
                id: 'brief',
                title: 'Cahier des charges',
                tab: 'mission' as const,
                path: metadata.briefPath,
              },
            ]
          : []),
        ...metadata.steps.map((step) => ({ ...step, tab: 'mission' as const })),
        ...metadata.optionalChallenges.map((challenge) => ({
          ...challenge,
          tab: 'defis' as const,
        })),
      ];
      if (
        new Set(sections.map(({ id }) => id)).size !== sections.length ||
        new Set(metadata.resources.map(({ id }) => id)).size !==
          metadata.resources.length
      )
        throw new Error('Identifiant éditorial dupliqué.');
      if (
        release &&
        metadata.publication.status !== 'published' &&
        (sections.length ||
          metadata.resources.length ||
          metadata.learningObjectives.length ||
          metadata.hints?.length ||
          metadata.simulations.length)
      )
        throw new Error(
          'Seules les métadonnées publiques des cours non publiés sont permises dans une release.',
        );
      if (release) {
        const accepted = new Set([
          'metadata.json',
          ...sections.map(({ path }) => path),
          ...metadata.resources.map(({ path }) => path),
        ]);
        for (const file of await readdir(entryRoot, {
          recursive: true,
          withFileTypes: true,
        })) {
          if (
            !file.isDirectory() &&
            (!file.isFile() ||
              !accepted.has(
                relative(entryRoot, join(file.parentPath, file.name)),
              ))
          )
            throw new Error('Fichier éditorial non déclaré.');
        }
      }
      const documents = await Promise.all(
        sections.map(async ({ id, title, path, tab }) => ({
          tab,
          id,
          title,
          markdown: await readFile(await safeFile(entryRoot, path), 'utf8'),
        })),
      );
      if (documents.some(({ markdown }) => !markdown.trim()))
        throw new Error('Document Markdown vide.');
      const assets = new Map<string, Asset>();
      const illustrations: EditorialLesson['illustrations'] = [];
      for (const resource of metadata.resources) {
        const file = await safeFile(entryRoot, resource.path);
        if (resource.kind === 'illustration') {
          const mime =
            rasterTypes[resource.path.split('.').at(-1)!.toLowerCase()]!;
          assets.set(resource.id, { file, mime });
          illustrations.push({
            path: resource.path,
            title: resource.title,
            alt: resource.alt!,
            url: `/api/lab/${id}/illustrations/${resource.id}`,
          });
        }
      }
      for (const document of documents)
        validateMarkdown(document.markdown, illustrations);
      result.set(id, {
        status: metadata.publication.status,
        assets,
        lesson: {
          documents,
          illustrations,
          simulations: metadata.simulations,
          learningObjectives: metadata.learningObjectives,
          hints: metadata.hints ?? [],
        },
      });
    }
  }
  if (
    release &&
    (result.size !== catalog.experiments.length ||
      catalog.experiments.some(({ workshop }) => workshop))
  )
    throw new Error(
      'Une release exige une métadonnée par expérience et aucun atelier v1 embarqué.',
    );
  return result;
}
