import { execFileSync } from 'node:child_process';

const showcaseImporters = new Set([
  '.',
  'apps/showcase',
  'packages/simulation-sdk',
  'packages/ui',
]);

function scopedLockfile(lockfile, scope) {
  const match = /^importers:\n([\s\S]*?)(?=^\S|(?![\s\S]))/m.exec(lockfile);
  if (!match) return lockfile;
  const importers = match[1].replace(
    /^ {2}([^\s:]+):(?: \{\})?\n(?:^ {4}[^\n]*\n|^\n)*/gm,
    (entry, name) =>
      (
        scope === 'showcase'
          ? showcaseImporters.has(name)
          : name !== 'apps/showcase'
      )
        ? entry
        : '',
  );
  return (
    lockfile.slice(0, match.index) +
    'importers:\n' +
    importers +
    lockfile.slice(match.index + match[0].length)
  );
}

export function changedPaths({
  before,
  head,
  pullRequest = false,
  cwd,
  scope,
}) {
  const sha = /^[0-9a-f]{40}$/;
  if (!sha.test(before ?? '') || !sha.test(head ?? '') || /^0+$/.test(before))
    return null;
  const git = (...args) =>
    execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  try {
    const base = pullRequest ? git('merge-base', before, head).trim() : before;
    const paths = git(
      'diff',
      '--name-only',
      '--no-renames',
      '-z',
      base,
      head,
      '--',
    )
      .split('\0')
      .filter(Boolean);
    if (paths.includes('pnpm-lock.yaml')) {
      const oldLock = git('show', `${base}:pnpm-lock.yaml`);
      const newLock = git('show', `${head}:pnpm-lock.yaml`);
      if (scopedLockfile(oldLock, scope) === scopedLockfile(newLock, scope))
        return paths.filter((path) => path !== 'pnpm-lock.yaml');
    }
    return paths;
  } catch {
    return null;
  }
}

export function affectsPlatform(paths) {
  return (
    paths === null ||
    paths.some(
      (path) =>
        !/^(?:apps\/showcase\/|infrastructure\/showcase\/|\.github\/workflows\/showcase\.yml$|content\/pedagogical\/|tooling\/content\/|\.github\/workflows\/content\.yml$|experiences\/|templates\/|tooling\/simulation\/|docs\/|\.github\/workflows\/simulations\.yml$)/.test(
          path,
        ),
    )
  );
}

export function affectsShowcase(paths) {
  return (
    paths === null ||
    paths.some((path) =>
      /^(?:apps\/showcase\/|packages\/(?:ui|simulation-sdk)\/|infrastructure\/showcase\/|apps\/web\/public\/visual\/(?:galaxy\/survey\.webp$|planets\/world-(?:[0-9]{2}-mobile|07-portrait)\.webp$)|apps\/web\/src\/audio\/|apps\/web\/src\/(?:campaign\/(?:use-chart-camera|use-reduced-motion|galaxy-model|model)|settings\/local-preferences)\.ts$|tooling\/simulation\/changes\.mjs$|\.github\/workflows\/showcase\.yml$|\.dockerignore$|\.nvmrc$|package\.json$|tsconfig\.base\.json$|eslint\.config\.js$|pnpm-(?:lock\.yaml|workspace\.yaml)$)/.test(
        path,
      ),
    )
  );
}

export function affectsSimulations(paths) {
  return (
    paths === null ||
    paths.some(
      (path) =>
        !path.startsWith('content/pedagogical/') &&
        !/^tooling\/simulation\/changes(?:\.test)?\.mjs$/.test(path) &&
        /^(?:experiences\/|templates\/|tooling\/simulation\/|packages\/content-schema\/|content\/|\.github\/workflows\/simulations\.yml$|\.nvmrc$|package\.json$|pnpm-(?:lock\.yaml|workspace\.yaml)$)/.test(
          path,
        ),
    )
  );
}

export function selectBuilds(projects, paths, requested) {
  if (
    requested &&
    requested !== 'all' &&
    !projects.some(
      ({ id, status }) => id === requested && status !== 'archived',
    )
  )
    throw new Error('Projet manuel inconnu ou archivé.');

  const generalChange = paths?.some(
    (path) =>
      affectsSimulations([path]) &&
      !/^(?:experiences\/|templates\/|tooling\/simulation\/shared\/)/.test(
        path,
      ),
  );
  return projects
    .filter((project) => {
      if (project.status === 'archived') return false;
      if (requested) return requested === 'all' || project.id === requested;
      return (
        paths === null ||
        generalChange ||
        paths.some((path) => {
          if (path.startsWith(project.directory + '/')) return true;
          if (path.startsWith('templates/')) return project.demo;
          const dependency = /^tooling\/simulation\/shared\/([^/]+)\//.exec(
            path,
          )?.[1];
          return dependency && project.sharedDependencies.includes(dependency);
        })
      );
    })
    .flatMap((project) =>
      ['native', 'web']
        .filter((target) => project.build[target])
        .map((target) => ({
          id: project.id,
          target,
          directory: project.directory,
          status: project.status,
        })),
    );
}

export function taggedProject(tag) {
  const match =
    /^sim\/([a-z0-9]+(?:-[a-z0-9]+)*)\/v(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/.exec(
      tag,
    );
  if (!match)
    throw new Error('Tag attendu : sim/<id>/v<majeur>.<mineur>.<correctif>.');
  return match[1];
}
