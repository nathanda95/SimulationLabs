import { lstat, readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { simulationSchema } from '../../packages/content-schema/src/simulation.ts';

async function inspect(path) {
  const stat = await lstat(path).catch((error) => {
    if (error.code === 'ENOENT') return undefined;
    throw error;
  });
  if (
    stat &&
    (stat.isSymbolicLink() ||
      (!stat.isDirectory() && (!stat.isFile() || stat.nlink !== 1)))
  )
    throw new Error(`Type de fichier ou lien refusé : ${path}`);
  return stat;
}

async function resolveWithin(root, relative, allowMissing = false) {
  let path = root;
  let stat = await inspect(path);
  for (const part of relative === '.' ? [] : relative.split('/')) {
    if (stat && !stat.isDirectory())
      throw new Error(`Répertoire attendu : ${path}`);
    path = join(path, part);
    stat = await inspect(path);
    if (!stat && !allowMissing) throw new Error(`Chemin introuvable : ${path}`);
  }
  return { path, stat };
}

async function checkAsset(path, stat) {
  if (!stat.isDirectory()) return;
  for (const name of await readdir(path)) {
    const child = join(path, name);
    await checkAsset(child, await inspect(child));
  }
}

export async function validateProject(
  root,
  { expected, catalog, allowMissingCatalog = false } = {},
) {
  const { path, stat } = await resolveWithin(root, 'simulation.json');
  if (!stat.isFile()) throw new Error(`Manifeste attendu : ${path}`);
  const manifest = simulationSchema.parse(
    JSON.parse(await readFile(path, 'utf8')),
  );
  if (
    expected &&
    (manifest.id !== expected.id || manifest.worldId !== expected.worldId)
  )
    throw new Error(
      'Les identifiants doivent correspondre au chemin du projet.',
    );
  if (
    expected &&
    manifest.status === 'ready' &&
    (catalog || !allowMissingCatalog)
  ) {
    const nodes = [...(catalog?.experiments ?? []), ...(catalog?.bosses ?? [])];
    if (
      catalog?.mode !== 'production' ||
      !nodes.some(
        ({ id, worldId }) => id === manifest.id && worldId === manifest.worldId,
      )
    )
      throw new Error(
        'Un projet ready exige un nœud correspondant dans le catalogue de production.',
      );
  }

  const source = await resolveWithin(root, manifest.build.sourceDir);
  if (
    !source.stat?.isDirectory() ||
    !(await inspect(join(source.path, 'CMakeLists.txt')))?.isFile()
  )
    throw new Error('CMakeLists.txt absent du répertoire source.');
  if (manifest.build.outputDir) {
    const output = await resolveWithin(root, manifest.build.outputDir, true);
    if (output.stat && !output.stat.isDirectory())
      throw new Error('Le chemin de sortie doit désigner un répertoire.');
    if (manifest.build.entrypoint) {
      const entry = await resolveWithin(
        root,
        `${manifest.build.outputDir}/${manifest.build.entrypoint}`,
        true,
      );
      if (entry.stat && !entry.stat.isFile())
        throw new Error('L’entrée Web doit désigner un fichier.');
    }
  }
  for (const asset of manifest.assets) {
    const { path, stat } = await resolveWithin(root, asset);
    await checkAsset(path, stat);
  }
  return manifest;
}

async function directories(root) {
  const entries = await readdir(root, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isSymbolicLink())
      throw new Error(`Lien refusé : ${join(root, entry.name)}`);
  }
  return entries.filter(
    (entry) => entry.isDirectory() && !entry.name.startsWith('.'),
  );
}

export async function validateExperiences(
  root,
  catalog,
  { allowMissingCatalog = false } = {},
) {
  if (!(await inspect(root))?.isDirectory())
    throw new Error(`Répertoire attendu : ${root}`);
  const projects = new Map();
  for (const world of await directories(root)) {
    for (const project of await directories(join(root, world.name))) {
      const expected = { worldId: world.name, id: project.name };
      const path = join(root, world.name, project.name);
      try {
        const manifest = await validateProject(path, {
          expected,
          catalog,
          allowMissingCatalog,
        });
        if (projects.has(manifest.id))
          throw new Error(`ID dupliqué : ${manifest.id}`);
        projects.set(manifest.id, manifest);
      } catch (error) {
        throw new Error(`${path} : ${error.message}`, { cause: error });
      }
    }
  }
  return [...projects.values()];
}
