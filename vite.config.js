import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  // Relative base so the build works on GitHub Pages or any sub-folder.
  base: './',
  build: {
    rollupOptions: {
      input: {
        map: resolve(import.meta.dirname, 'index.html'),
        trophies: resolve(import.meta.dirname, 'trophies.html'),
      },
    },
  },
});
