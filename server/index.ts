import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { app } from './app.js';

// Carica .env se presente (OPENROUTER_API_KEY, PORT...)
try {
  process.loadEnvFile();
} catch {
  /* nessun file .env */
}

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// In produzione Express serve anche il frontend compilato da Vite
if (isProd) {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const clientDir = path.resolve(__dirname, '../client');
  app.use(express.static(clientDir));
  app.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(path.join(clientDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Server in ascolto su http://localhost:${PORT}`);
  if (!process.env.OPENROUTER_API_KEY) {
    console.warn('⚠️  OPENROUTER_API_KEY non impostata: la scansione foto non funzionerà. Aggiungila nel file .env');
  }
});
