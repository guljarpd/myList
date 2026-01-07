import { Router, Request, Response } from 'express';
import { addToMyList, listMyItems, removeFromMyList } from '../services/myListService';
import type { ContentType } from '../types';
import { validate } from '../middleware/validate';
import { AddToMyListSchema } from '../schemas/myList';

export const myListRouter = Router();

myListRouter.post('/', validate(AddToMyListSchema), async (req: Request, res: Response) => {
  const userId = (req as unknown as { userId: string }).userId;
  const { contentId, contentType } = req.body as { contentId?: string; contentType?: ContentType };
  if (!contentId || !contentType) {
    return res.status(400).json({ error: 'contentId and contentType required' });
  }
  const result = await addToMyList(userId, contentId, contentType);
  if (!result.ok) {
    const err = result.error || 'Internal error';
    const status = err === 'Already in list' ? 409 : err.endsWith('not found') ? 404 : 500;
    return res.status(status).json({ error: err });
  }
  return res.status(201).json({ item: { contentId, contentType } });
});

myListRouter.delete('/:contentId', async (req: Request, res: Response) => {
  const userId = (req as unknown as { userId: string }).userId;
  const { contentId } = req.params;
  const result = await removeFromMyList(userId, contentId);
  if (!result.ok) {
    return res.status(404).json({ error: result.error });
  }
  return res.status(204).send();
});

myListRouter.get('/', async (req: Request, res: Response) => {
  const userId = (req as unknown as { userId: string }).userId;
  const limit = Math.min(parseInt((req.query.limit as string) || '20', 10), 100);
  const cursor = (req.query.cursor as string) || null;
  const payload = await listMyItems(userId, limit, cursor);
  return res.json(payload);
});
