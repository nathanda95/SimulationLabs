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
  affectsShowcase,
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

it.each([
  ['apps/showcase/src/main.tsx', false, true],
  ['infrastructure/showcase/compose.yml', false, true],
  ['.github/workflows/showcase.yml', false, true],
  ['apps/api/src/server.ts', true, false],
  ['apps/web/src/campaign/campaign.tsx', true, false],
  ['apps/web/src/campaign/use-chart-camera.ts', true, true],
  ['apps/web/public/visual/planets/world-07-mobile.webp', true, true],
  ['apps/web/public/visual/planets/world-08-mobile.webp', true, false],
  ['packages/ui/src/tokens.css', true, true],
  ['packages/simulation-sdk/src/index.ts', true, true],
  ['docs/STATUS.md', false, false],
])('filtre les consommateurs de %s', (path, platform, showcase) => {
  expect(affectsPlatform([path])).toBe(platform);
  expect(affectsShowcase([path])).toBe(showcase);
});

it('isole les importeurs du verrou et conserve les changements partagés', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'sa-lock-scope-'));
  const git = (...args) =>
    execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  function commit({ api = 1, showcase = 1, shared = 1 }) {
    writeFileSync(
      join(cwd, 'pnpm-lock.yaml'),
      `lockfileVersion: '9.0'\n\nimporters:\n\n  apps/api:\n    version: ${api}\n\n  apps/showcase:\n    version: ${showcase}\n\n  packages/ui: {}\n\nsnapshots:\n\n  package@${shared}: {}\n`,
    );
    git('add', 'pnpm-lock.yaml');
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
  }
  try {
    git('init');
    const before = commit({});
    const showcase = commit({ showcase: 2 });
    expect(changedPaths({ before, head: showcase, cwd })).toEqual([]);
    expect(
      changedPaths({ before, head: showcase, cwd, scope: 'showcase' }),
    ).toEqual(['pnpm-lock.yaml']);
    const api = commit({ showcase: 2, api: 2 });
    expect(changedPaths({ before: showcase, head: api, cwd })).toEqual([
      'pnpm-lock.yaml',
    ]);
    expect(
      changedPaths({ before: showcase, head: api, cwd, scope: 'showcase' }),
    ).toEqual([]);
    const shared = commit({ showcase: 2, api: 2, shared: 2 });
    for (const scope of ['showcase', undefined])
      expect(changedPaths({ before: api, head: shared, cwd, scope })).toEqual([
        'pnpm-lock.yaml',
      ]);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

it('ne planifie pas les projets sur la seule modification du filtre CI', () => {
  expect(
    affectsSimulations([
      'tooling/simulation/changes.mjs',
      'tooling/simulation/changes.test.mjs',
      'apps/showcase/vite.config.ts',
    ]),
  ).toBe(false);
  expect(affectsSimulations(['tooling/simulation/plan.mjs'])).toBe(true);
});
