import express, { Request, Response } from 'express';
import { myListRouter } from './routes/myList';
import { authMiddleware } from './middleware/auth';
import { authRouter } from './routes/auth';
import { authLimiter, apiLimiter } from './middleware/rateLimit';
import { contentRouter } from './routes/content';

export function createApp() {
  const app = express();
  app.use(express.json());

  app.get('/health', (_req: Request, res: Response) => res.json({ status: 'ok' }));

  app.use('/api/auth', authLimiter, authRouter);
  app.use('/api/my-list', apiLimiter, authMiddleware, myListRouter);
  app.use('/api/content', apiLimiter, authMiddleware, contentRouter);

  return app;
}
