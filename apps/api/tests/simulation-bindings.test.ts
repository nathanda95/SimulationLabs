import { expect, test } from 'vitest';
import {
  bindOfficialProjects,
  simulationAccess,
} from '../src/simulations/workshop.ts';
import { loadCatalog } from '../src/progression/catalog.ts';

test('le propriétaire du catalogue officiel récupère son projet et conserve sa démo de recette', async () => {
  const ownerId = 'c98e0ed7-14c7-4a1f-9508-8357119e2b83';
  const otherId = '15349e58-d426-4d60-963e-30ae4c8ad10a';
  const fixture = await loadCatalog('fixture');
  const experienceId = fixture.experiments[0]!.id;
  const demoFixture = { projectId: 'recette-phare', commit: 'a'.repeat(40) };
  const existing = [
    {
      userId: ownerId,
      experienceId,
      projectId: 'recette-rubans',
      target: 'web' as const,
      demoFixture,
    },
  ];
  expect(bindOfficialProjects(existing, ownerId, fixture)).toEqual(existing);
  const production = { ...fixture, mode: 'production' as const };
  const bindings = bindOfficialProjects(existing, ownerId, production);
  expect(bindings[0]).toEqual({
    userId: ownerId,
    experienceId,
    projectId: experienceId,
    target: 'web',
    demoFixture,
  });
  expect(bindings).toContain(existing[0]);
  const canRead = simulationAccess(bindings);
  for (const id of [experienceId, 'recette-phare', 'recette-rubans']) {
    expect(canRead(ownerId, id)).toBe(true);
    expect(canRead(otherId, id)).toBe(false);
  }
  expect(
    simulationAccess(bindOfficialProjects([], undefined, production))(
      otherId,
      experienceId,
    ),
  ).toBe(true);
});
