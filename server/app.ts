import express from 'express';
import { apiRouter } from './routes.js';

// App Express condivisa: usata dal server locale (index.ts) e dalla funzione Vercel (api/index.ts)
export const app = express();

app.use(express.json({ limit: '15mb' }));
app.use('/api', apiRouter);
