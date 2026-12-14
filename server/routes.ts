import { Router } from 'express';

export const apiRouter = Router();

apiRouter.get('/hello', (_req, res) => {
  res.json({ message: 'Ciao da Express!', time: new Date().toISOString() });
});
