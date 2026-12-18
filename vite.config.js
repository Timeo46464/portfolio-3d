import { defineConfig } from 'vite';

// base './' so the build works on any host (GitHub Pages sub-path, Netlify, Vercel…)
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 900 },
});
