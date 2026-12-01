export type OrbitParameters = Readonly<{ radius: number; frequency: number }>;
export type OrbitState = Readonly<{ elapsed: number; phase: number }>;

export const orbitDefaults: OrbitParameters = Object.freeze({
  radius: 50,
  frequency: 0.5,
});
export const initialOrbit: OrbitState = Object.freeze({ elapsed: 0, phase: 0 });

export function advanceOrbit(
  state: OrbitState,
  seconds: number,
  frequency: number,
): OrbitState {
  return {
    elapsed: state.elapsed + seconds,
    phase: (state.phase + seconds * frequency) % 1,
  };
}

export function orbitCoordinates(phase: number, radius: number) {
  const angle = phase * Math.PI * 2;
  return { x: radius * Math.cos(angle), y: radius * 0.55 * Math.sin(angle) };
}
