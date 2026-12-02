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

  it('autorise la fixture HTTPS explicitement sur le domaine validé', () => {
    const preview = {
      ...production,
      AUTH_ORIGIN: 'https://simulation-lab.nathanda95.fr',
      AUTH_COOKIE_SECURE: 'true',
      CATALOG_MODE: 'fixture',
      ALLOW_FIXTURE_ON_HTTPS: 'true',
    };
    expect(() => assertProductionConfig(preview)).not.toThrow();
    expect(() =>
      assertProductionConfig({ ...preview, AUTH_COOKIE_SECURE: 'false' }),
    ).toThrow();
    expect(() =>
      assertProductionConfig({
        ...preview,
        AUTH_ORIGIN: production.AUTH_ORIGIN,
      }),
    ).toThrow();
    expect(() =>
      assertProductionConfig({ ...preview, ALLOW_FIXTURE_ON_HTTPS: 'false' }),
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
