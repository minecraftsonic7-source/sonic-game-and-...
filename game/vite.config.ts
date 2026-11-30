import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    outDir: '../app/src/main/assets/game',
    emptyOutDir: true,
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 2000,
  },
  server: {
    host: true,
    port: 5173,
  },
});
