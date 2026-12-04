import { execFileSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  affectsPlatform,
  affectsSimulations,
  changedPaths,
  selectBuilds,
  taggedProject,
} from './changes.mjs';

const projects = [
  {
    id: 'a',
    status: 'ready',
    directory: 'experiences/world/a',
    sharedDependencies: ['physics'],
    build: { native: true, web: true },
  },
  {
    id: 'b',
    status: 'draft',
    directory: 'experiences/world/b',
    sharedDependencies: [],
    build: { native: true, web: false },
  },
  {
    id: 'old',
    status: 'archived',
    directory: 'experiences/world/old',
    sharedDependencies: ['physics'],
    build: { native: true, web: true },
  },
];
const jobs = (paths, requested) =>
  selectBuilds(projects, paths, requested).map(
    ({ id, target }) => `${id}/${target}`,
  );

describe('Matrice de compilation', () => {
  it('cible un projet imbriqué, avec une ligne par cible activée', () => {
    expect(jobs(['experiences/world/a/assets/deep/file.txt'])).toEqual([
      'a/native',
      'a/web',
    ]);
    expect(jobs(['experiences/world/b/src/main.cpp'])).toEqual(['b/native']);
    expect(jobs(['experiences/world/absent/code.cpp'])).toEqual([]);
  });

  it('borne les dépendances partagées et élargit la sélection sur les changements communs', () => {
    expect(jobs(['tooling/simulation/shared/physics/config.txt'])).toEqual([
      'a/native',
      'a/web',
    ]);
    expect(jobs(['tooling/simulation/build.mjs'])).toEqual([
      'a/native',
      'a/web',
      'b/native',
    ]);
    expect(jobs(null)).toEqual(jobs([], 'all'));
  });

  it('gère une matrice vide, les déclenchements manuels et un nouveau projet', () => {
    expect(jobs(['apps/web/src/main.tsx'])).toEqual([]);
    expect(jobs([], 'b')).toEqual(['b/native']);
    expect(() => jobs([], 'old')).toThrow('inconnu ou archivé');
    const added = {
      ...projects[1],
      id: 'new',
      directory: 'experiences/world/new',
    };
    expect(
      selectBuilds(
        [...projects, added],
        ['experiences/world/new/simulation.json'],
      ),
    ).toMatchObject([{ id: 'new', target: 'native' }]);
    expect(affectsPlatform(['experiences/world/new/simulation.json'])).toBe(
      false,
    );
    expect(affectsSimulations(['apps/web/src/main.tsx'])).toBe(false);
  });

  it('analyse plusieurs commits et conserve les deux chemins d’un renommage', () => {
    const cwd = mkdtempSync(join(tmpdir(), 'sa-diff-'));
    const git = (...args) =>
      execFileSync('git', args, {
        cwd,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      }).trim();
    const commit = () => {
      git('add', '-A');
      git(
        '-c',
        'user.email=test@example.invalid',
        '-c',
        'user.name=Test',
        'commit',
        '-m',
        'Fixture',
      );
      return git('rev-parse', 'HEAD');
    };
    const [old, renamed, removed, added] = [
      'experiences/world/a/resources/old.txt',
      'experiences/world/b/resources/new.txt',
      'experiences/world/a/removed.txt',
      'experiences/world/a/new.txt',
    ];
    try {
      git('init');
      for (const path of [old, removed]) {
        mkdirSync(dirname(join(cwd, path)), { recursive: true });
        writeFileSync(join(cwd, path), path);
      }
      const before = commit();
      writeFileSync(join(cwd, added), 'asset');
      commit();
      mkdirSync(dirname(join(cwd, renamed)), { recursive: true });
      renameSync(join(cwd, old), join(cwd, renamed));
      rmSync(join(cwd, removed));
      const head = commit();
      for (const pullRequest of [false, true]) {
        const paths = changedPaths({ before, head, pullRequest, cwd });
        expect(new Set(paths)).toEqual(new Set([old, renamed, removed, added]));
        expect(jobs(paths)).toEqual(['a/native', 'a/web', 'b/native']);
      }
      expect(changedPaths({ before: 'f'.repeat(40), head, cwd })).toBe(null);
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  });
});

it('un cours officiel ne reconstruit ni la plateforme ni les simulations', () => {
  const editorialChange = ['content/pedagogical/experiences/demo/course.md'];
  expect(affectsPlatform(editorialChange)).toBe(false);
  expect(affectsSimulations(editorialChange)).toBe(false);
});

it('sélectionne l’identifiant du tag de publication et refuse les autres formes', () => {
  expect(taggedProject('sim/exp-001/v0.1.0')).toBe('exp-001');
  for (const tag of [
    'exp-001',
    'sim/../v0.1.0',
    'sim/exp-001/v01.0.0',
    'sim/exp-001/v1.0',
    'sim/exp-001/v1.0.0/test',
  ]) {
    expect(() => taggedProject(tag)).toThrow('Tag attendu');
  }
});
