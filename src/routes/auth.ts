import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { UserModel } from '../models/user';
import { config } from '../config/env';
import { issueAccessToken, issueRefreshToken, rotateRefreshToken } from '../auth/tokens';
import { RefreshTokenModel } from '../models/refreshToken';
import { getRedisClient } from '../cache';
import { validate } from '../middleware/validate';
import { SignupSchema, LoginSchema, RefreshSchema } from '../schemas/auth';

export const authRouter = Router();

authRouter.post('/signup', validate(SignupSchema), async (req: Request, res: Response) => {
  const { name, email, password } = req.body as { name?: string; email?: string; password?: string };
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'name, email, password required' });
  }
  const existing = await UserModel.exists({ email }).lean();
  if (existing) {
    return res.status(409).json({ error: 'email already exists' });
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await UserModel.create({ name, email, passwordHash, preferences: {}, watchHistory: [] });
  const accessToken = await issueAccessToken(String(user._id));
  const refreshToken = await issueRefreshToken(String(user._id));
  return res.status(201).json({ token: accessToken, refreshToken, userId: String(user._id) });
});

authRouter.post('/login', validate(LoginSchema), async (req: Request, res: Response) => {
  const { email, password } = req.body as { email?: string; password?: string };
  if (!email || !password) {
    return res.status(400).json({ error: 'email and password required' });
  }
  const user = await UserModel.findOne({ email }).lean();
  if (!user) {
    return res.status(401).json({ error: 'invalid credentials' });
  }
  const ok = await bcrypt.compare(password, user.passwordHash as string);
  if (!ok) {
    return res.status(401).json({ error: 'invalid credentials' });
  }
  const accessToken = await issueAccessToken(String(user._id));
  const refreshToken = await issueRefreshToken(String(user._id));
  return res.json({ token: accessToken, refreshToken, userId: String(user._id) });
});

authRouter.post('/refresh', validate(RefreshSchema), async (req: Request, res: Response) => {
  const { refreshToken } = req.body as { refreshToken?: string };
  if (!refreshToken) {
    return res.status(400).json({ error: 'refreshToken required' });
  }
  try {
    const payload = jwt.verify(refreshToken, config.jwtRefreshSecret) as { sub: string; jti?: string };
    if (!payload.jti) {
      return res.status(401).json({ error: 'invalid token' });
    }
    const doc = await RefreshTokenModel.findOne({ jti: payload.jti, userId: payload.sub }).lean();
    if (!doc || doc.revoked) {
      return res.status(401).json({ error: 'invalid token' });
    }
    const newAccess = await issueAccessToken(payload.sub);
    const newRefresh = await rotateRefreshToken(payload.jti, payload.sub);
    return res.json({ token: newAccess, refreshToken: newRefresh });
  } catch {
    return res.status(401).json({ error: 'invalid token' });
  }
});

authRouter.post('/logout', async (req: Request, res: Response) => {
  const auth = req.headers.authorization || '';
  const prefix = 'Bearer ';
  if (!auth.startsWith(prefix)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const token = auth.slice(prefix.length).trim();
  try {
    const payload = jwt.verify(token, config.jwtSecret) as { sub: string; jti?: string; exp?: number };
    await RefreshTokenModel.updateMany({ userId: payload.sub, revoked: false }, { $set: { revoked: true } });
    const redis = getRedisClient();
    if (redis && payload.jti && payload.exp) {
      const ttlSec = Math.max(0, payload.exp - Math.floor(Date.now() / 1000));
      await redis.set(`blocklist:${payload.jti}`, '1', 'EX', ttlSec);
    }
    return res.status(204).send();
  } catch {
    return res.status(401).json({ error: 'Unauthorized' });
  }
});
