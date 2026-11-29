import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Docker serves the app at "/". The GitHub Pages live demo serves it at "/<repo>/",
// so the Pages workflow sets BASE_PATH at build time.
export default defineConfig({
  base: process.env.BASE_PATH || '/',
  plugins: [react()],
  server: { port: 3000 },
  preview: { port: 3000 },
  build: { sourcemap: false, target: 'es2020' },
});
