import { spawnSync } from 'node:child_process';
import { mkdir, readdir, lstat, stat } from 'node:fs/promises';
import { resolve, join, relative } from 'node:path';
import { parseArgs } from 'node:util';
import { validateProject } from './projects.mjs';

const { values } = parseArgs({
  options: {
    directory: { type: 'string' },
    target: { type: 'string' },
    artifact: { type: 'string' },
  },
});
const { directory, target, artifact } = values;
if (!directory || !artifact || !['native', 'web'].includes(target))
  throw new Error('Fournir --directory, --artifact et --target native|web.');
const project = resolve(directory);
const manifest = await validateProject(project);
if (!manifest.build[target] || manifest.status === 'archived')
  throw new Error('Cible désactivée ou projet archivé.');

const run = (binary, args) => {
  const result = spawnSync(binary, args, { cwd: project, stdio: 'inherit' });
  if (result.status !== 0)
    throw new Error(`${binary} a échoué.`, { cause: result.error });
};
const build = resolve(project, 'build', target);
run('cmake', [
  '--preset',
  target,
  '-S',
  resolve(project, manifest.build.sourceDir),
  '-B',
  build,
]);
run('cmake', [
  '--build',
  build,
  '--target',
  manifest.build.target,
  '--parallel',
  '2',
]);

if (target === 'native') {
  // Build any test targets registered alongside the application's target.
  run('cmake', ['--build', build, '--parallel', '2']);
  run('ctest', ['--test-dir', build, '--output-on-failure']);
} else {
  await validateProject(project);
  const output = resolve(project, manifest.build.outputDir);
  const entrypoint = await stat(join(output, manifest.build.entrypoint));
  if (!entrypoint.isFile() || !entrypoint.size)
    throw new Error('Entrée Web vide ou absente.');
  async function bundleFiles(folder) {
    const result = [];
    for (const name of await readdir(folder)) {
      const file = join(folder, name);
      const entry = await lstat(file);
      if (entry.isDirectory()) result.push(...(await bundleFiles(file)));
      else if (entry.isFile() && entry.nlink === 1) result.push(file);
      else throw new Error(`Fichier non publiable : ${relative(output, file)}`);
    }
    return result;
  }
  const files = await bundleFiles(output);
  for (const extension of ['.js', '.wasm']) {
    if (!files.some((file) => file.endsWith(extension)))
      throw new Error(`Bundle sans ${extension}.`);
  }
  const destination = resolve(artifact);
  if (!relative(output, destination).startsWith('../'))
    throw new Error('L’archive doit être extérieure au bundle.');
  await mkdir(destination, { recursive: true });
  run('tar', [
    '-czf',
    join(destination, `${manifest.id}-web.tar.gz`),
    '-C',
    output,
    '.',
  ]);
}
