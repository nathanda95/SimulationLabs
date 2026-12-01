import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { validateExperiences, validateProject } from './projects.mjs';

let root;
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'sa-manifest-'));
});
afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

async function project(worldId, id, fields = {}) {
  const dir = join(root, worldId, id);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, 'CMakeLists.txt'), '');
  await writeFile(
    join(dir, 'simulation.json'),
    JSON.stringify({
      schemaVersion: 1,
      id,
      worldId,
      name: 'Projet fictif',
      language: 'cpp',
      framework: 'raylib',
      status: 'draft',
      build: {
        system: 'cmake',
        sourceDir: '.',
        target: 'simulation',
        native: true,
        web: false,
      },
      assets: [],
      sharedDependencies: [],
      ...fields,
    }),
  );
  return dir;
}

describe('Contrat de simulation', () => {
  it('découvre un projet simple et un projet multifichier avec ressource imbriquée', async () => {
    await project('world-a', 'demo-simple');
    const dir = await project('world-a', 'demo-multifichier', {
      assets: ['assets'],
    });
    await mkdir(join(dir, 'assets', 'palette'), { recursive: true });
    await writeFile(join(dir, 'assets', 'palette', 'couleur.txt'), '10 20 30');
    await writeFile(join(dir, 'main.cpp'), '');
    await writeFile(join(dir, 'palette.cpp'), '');
    expect(
      (await validateExperiences(root)).map(({ id }) => id).sort(),
    ).toEqual(['demo-multifichier', 'demo-simple']);
  });

  it.each(['../outside', '/tmp', 'a//b', 'C:/absolute', 'x\\y'])(
    'refuse le chemin %s',
    async (asset) => {
      const dir = await project('world-a', 'demo', { assets: [asset] });
      await expect(validateProject(dir)).rejects.toThrow(
        'Chemin relatif attendu',
      );
    },
  );

  it('refuse les liens imbriqués dans les ressources et dans le chemin de sortie', async () => {
    const dir = await project('world-a', 'demo', { assets: ['assets'] });
    await mkdir(join(dir, 'assets'));
    await symlink(root, join(dir, 'assets', 'outside'));
    await expect(validateProject(dir)).rejects.toThrow('lien refusé');
    const output = await project('world-a', 'web', {
      build: {
        system: 'cmake',
        sourceDir: '.',
        target: 'simulation',
        native: false,
        web: true,
        outputDir: 'dist/web',
        entrypoint: 'index.html',
      },
    });
    await symlink(root, join(output, 'dist'));
    await expect(validateProject(output)).rejects.toThrow('lien refusé');
  });

  it('refuse les doublons et les projets ready sans association officielle', async () => {
    await project('world-a', 'duplicate');
    await project('world-b', 'duplicate');
    await expect(validateExperiences(root)).rejects.toThrow(
      'ID dupliqué : duplicate',
    );
    await project('world-a', 'candidate', { status: 'ready' });
    await expect(validateExperiences(root)).rejects.toThrow(
      'catalogue de production',
    );
  });
});
