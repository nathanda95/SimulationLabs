import { expect, test } from 'vitest';
import { projectTrophyEntries } from '../src/index.js';

test('la première preuve admissible donne un succès unique malgré les doublons', () => {
  const definition = {
    id: 'fixture-trophy',
    title: 'Trophée fictif',
    description: 'Critère de recette',
    rule: { event: 'bronze', nodeId: 'fixture-a' },
  } as const;
  const first = new Date('2026-12-01T10:00:00Z');
  const later = new Date('2026-12-02T10:00:00Z');
  const evidence = {
    rewardKey: 'medal:bronze:fixture-a',
    sourceId: 'fixture-a',
    createdAt: first,
  };
  const unrelated = {
    rewardKey: 'medal:bronze:fixture-b',
    sourceId: 'fixture-b',
    createdAt: first,
  };
  expect(
    projectTrophyEntries([definition], [unrelated])[0]?.awardedAt,
  ).toBeNull();
  const result = projectTrophyEntries(
    [definition],
    [{ ...evidence, createdAt: later }, unrelated, evidence, evidence],
  );
  expect(result).toHaveLength(1);
  expect(result[0]?.awardedAt).toBe(first.toISOString());
});
