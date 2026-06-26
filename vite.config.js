import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
      '/uploads': 'http://localhost:3000',
    },
  },
  build: {
    // server.js serves the built app from ./dist — keep this in sync with
    // DIST_DIR in server.js. emptyOutDir is fine here because dist/ only
    // ever contains build output, never user-uploaded files.
    outDir: 'dist',
    emptyOutDir: true,
  },
  publicDir: 'public',
});
