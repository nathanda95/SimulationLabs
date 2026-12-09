import { defineConfig } from 'vite';

export default defineConfig({
  resolve: { dedupe: ['react', 'react-dom'] },
  build: {
    assetsInlineLimit: 0,
    rolldownOptions: {
      input: ['index.html', 'demo/index.html', 'etude-de-cas/index.html'],
    },
  },
});
