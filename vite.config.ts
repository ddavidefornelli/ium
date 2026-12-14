import { defineConfig } from 'vite';

export default defineConfig({
  root: 'client',
  build: {
    outDir: '../dist/client',
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    proxy: {
      // In sviluppo le chiamate /api vengono inoltrate al server Express
      '/api': 'http://localhost:3000',
    },
  },
});
