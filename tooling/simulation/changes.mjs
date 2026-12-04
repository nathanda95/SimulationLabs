import { execFileSync } from 'node:child_process';

export function changedPaths({ before, head, pullRequest = false, cwd }) {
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
    return git('diff', '--name-only', '--no-renames', '-z', base, head, '--')
      .split('\0')
      .filter(Boolean);
  } catch {
    return null;
  }
}

export function affectsPlatform(paths) {
  return (
    paths === null ||
    paths.some(
      (path) =>
        !/^(?:content\/pedagogical\/|tooling\/content\/|\.github\/workflows\/content\.yml$|experiences\/|templates\/|tooling\/simulation\/|docs\/|\.github\/workflows\/simulations\.yml$)/.test(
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
