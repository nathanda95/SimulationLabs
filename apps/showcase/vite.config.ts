import { defineConfig } from 'vite';
import { htmlInputs, showcaseMetadata } from './metadata.ts';

export default defineConfig({
  plugins: [showcaseMetadata()],
  resolve: { dedupe: ['react', 'react-dom', '@simulation-academy/ui'] },
  build: {
    assetsInlineLimit: 0,
    rolldownOptions: { input: htmlInputs },
  },
});
