export function assertProductionConfig(env: NodeJS.ProcessEnv) {
  const { AUTH_ORIGIN, AUTH_COOKIE_SECURE, CATALOG_MODE, PGDATABASE } = env;
  if (!PGDATABASE || !AUTH_ORIGIN || !CATALOG_MODE)
    throw new Error(
      'PostgreSQL, le catalogue et l’origine sont requis en production.',
    );

  const origin = new URL(AUTH_ORIGIN);
  if (origin.origin !== AUTH_ORIGIN)
    throw new Error('AUTH_ORIGIN doit être une origine canonique sans chemin.');

  const localFixture =
    CATALOG_MODE === 'fixture' &&
    origin.protocol === 'http:' &&
    origin.hostname === '127.0.0.1' &&
    AUTH_COOKIE_SECURE === 'false';
  if (
    !localFixture &&
    (CATALOG_MODE !== 'production' ||
      origin.protocol !== 'https:' ||
      AUTH_COOKIE_SECURE === 'false')
  )
    throw new Error(
      'La production exige le catalogue officiel et une session HTTPS sécurisée.',
    );
}
