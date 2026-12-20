import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  publicDir: 'assets',
  server: { port: 5173, strictPort: true },
  // Unminified to match the dev server, which got past shader 399 on an Intel GPU where the minified build stalled.
  build: { target: 'esnext', chunkSizeWarningLimit: 4000, minify: false },
  optimizeDeps: { exclude: ['@dimforge/rapier3d-compat'] },
});
