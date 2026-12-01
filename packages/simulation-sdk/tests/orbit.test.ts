import { expect, test } from 'vitest';
import {
  advanceOrbit,
  initialOrbit,
  orbitCoordinates,
  orbitDefaults,
} from '../src/index.js';

test('le rayon modifie la position et la fréquence modifie la phase', () => {
  expect(orbitCoordinates(0, 25)).toEqual({ x: 25, y: 0 });
  expect(orbitCoordinates(0, 70)).toEqual({ x: 70, y: 0 });
  expect(advanceOrbit(initialOrbit, 0.5, 0.5)).toEqual({
    elapsed: 0.5,
    phase: 0.25,
  });
  expect(advanceOrbit(initialOrbit, 0.5, 1)).toEqual({
    elapsed: 0.5,
    phase: 0.5,
  });
});

test('la phase se replie sans perdre le temps et le départ est reproductible', () => {
  const run = () =>
    advanceOrbit(
      advanceOrbit(initialOrbit, 2, orbitDefaults.frequency),
      0.5,
      orbitDefaults.frequency,
    );
  expect(run()).toEqual({ elapsed: 2.5, phase: 0.25 });
  expect(run()).toEqual(run());
  expect(initialOrbit).toEqual({ elapsed: 0, phase: 0 });
});
