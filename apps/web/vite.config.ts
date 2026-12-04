import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

const api = process.env.API_PROXY_TARGET ?? 'http://127.0.0.1:3001';

export default defineConfig({
  plugins: [tailwindcss()],
  server: {
    host: process.env.WEB_HOST ?? '127.0.0.1',
    port: 5173,
    proxy: { '/api': api, '/s/': api },
  },
});
