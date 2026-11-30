import { createApp } from './app.ts';

const app = createApp();

try {
  const address = await app.listen({
    host: process.env.API_HOST ?? '127.0.0.1',
    port: 3001,
  });
  console.info(`API disponible sur ${address}`);
} catch (error) {
  console.error(error);
  process.exitCode = 1;
}
