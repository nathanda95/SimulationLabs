import Fastify from 'fastify';
import { registerAuth } from './auth/routes.ts';

export function createApp(auth?: Parameters<typeof registerAuth>[1]) {
  const app = Fastify();

  app.get('/api/health', async () => ({ status: 'ok' }));

  if (auth) registerAuth(app, auth);

  return app;
}
