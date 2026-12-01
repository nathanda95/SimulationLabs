import { describe, expect, it } from 'vitest';
import { assertProductionConfig } from '../src/production-config.ts';

const production = {
  PGDATABASE: 'simulation_academy',
  AUTH_ORIGIN: 'https://simulation-lab.example.invalid',
  CATALOG_MODE: 'production',
};
const fixture = {
  PGDATABASE: 'simulation_academy',
  AUTH_ORIGIN: 'http://127.0.0.1:18080',
  AUTH_COOKIE_SECURE: 'false',
  CATALOG_MODE: 'fixture',
};

describe('Configuration de production', () => {
  it('accepte les sessions sécurisées et la recette locale explicite', () => {
    expect(() => assertProductionConfig(production)).not.toThrow();
    expect(() => assertProductionConfig(fixture)).not.toThrow();
  });

  it.each([
    { AUTH_COOKIE_SECURE: 'false' },
    { AUTH_ORIGIN: 'http://127.0.0.1:18080' },
    { AUTH_ORIGIN: 'https://simulation-lab.example.invalid/route' },
    { CATALOG_MODE: 'fixture' },
    { PGDATABASE: '' },
  ])('refuse la production mal configurée (%j)', (overrides) => {
    expect(() =>
      assertProductionConfig({ ...production, ...overrides }),
    ).toThrow();
  });

  it('refuse le mode de recette sur un hôte externe', () => {
    expect(() =>
      assertProductionConfig({
        ...fixture,
        AUTH_ORIGIN: 'http://example.invalid:18080',
      }),
    ).toThrow();
  });
});
