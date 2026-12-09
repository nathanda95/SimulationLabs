import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rolldownOptions: {
      input: ['index.html', 'demo/index.html', 'etude-de-cas/index.html'],
    },
  },
});
