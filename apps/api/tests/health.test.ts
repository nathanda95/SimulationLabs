import { expect, test } from 'vitest';
import { createApp } from '../src/app.ts';

test('GET /api/health répond avec le statut de l’API', async () => {
  const app = createApp();

  try {
    const response = await app.inject({ method: 'GET', url: '/api/health' });
    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toMatch(/^application\/json/);
    expect(response.json()).toEqual({ status: 'ok' });
  } finally {
    await app.close();
  }
});
