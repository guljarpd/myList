import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/env';
import { getRedisClient } from '../cache';

export async function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const auth = req.headers.authorization || '';
  const prefix = 'Bearer ';
  if (!auth.startsWith(prefix)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const token = auth.slice(prefix.length).trim();
  try {
    const payload = jwt.verify(token, config.jwtSecret) as { sub: string; jti?: string };
    const redis = getRedisClient();
    if (redis && payload.jti) {
      const blocked = await redis.get(`blocklist:${payload.jti}`);
      if (blocked) {
        return res.status(401).json({ error: 'Unauthorized' });
      }
    }
    (req as unknown as { userId: string }).userId = payload.sub;
    next();
  } catch {
    return res.status(401).json({ error: 'Unauthorized' });
  }
}
