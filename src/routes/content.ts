import { Router, Request, Response } from 'express';
import { listContent } from '../services/contentService';
import { validate } from '../middleware/validate';
import { z } from 'zod';

export const contentRouter = Router();

const ListSchema = z.object({
  query: z.object({
    limit: z.string().optional(),
    cursor: z.string().optional(),
    type: z.enum(['movie', 'tvshow', 'all']).optional(),
    q: z.string().optional()
  })
});

contentRouter.get('/', validate(ListSchema), async (req: Request, res: Response) => {
  const { limit, cursor, type, q } = req.query as Record<string, string>;
  const parsedLimit = limit ? parseInt(limit, 10) : undefined;
  const result = await listContent({ limit: parsedLimit, cursor, type: (type as any) || 'all', q });
  res.json(result);
});

