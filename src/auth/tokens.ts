import jwt, { Secret, JwtPayload, SignOptions } from 'jsonwebtoken';
import { config } from '../config/env';
import { RefreshTokenModel } from '../models/refreshToken';

function createJti(): string {
  return Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
}

export async function issueAccessToken(userId: string): Promise<string> {
  const jti = createJti();
  const secret: Secret = config.jwtSecret;
  const options: SignOptions = { expiresIn: config.accessTokenTtlSec, jwtid: jti };
  return jwt.sign({ sub: userId }, secret, options);
}

export async function issueRefreshToken(userId: string): Promise<string> {
  const jti = createJti();
  const secret: Secret = config.jwtRefreshSecret;
  const options: SignOptions = { expiresIn: config.refreshTokenTtlSec };
  const token = jwt.sign({ sub: userId, jti }, secret, options);
  const decoded = jwt.decode(token) as JwtPayload;
  const expDate = decoded.exp ? new Date(decoded.exp * 1000) : new Date(Date.now() + 7 * 864e5);
  await RefreshTokenModel.create({ userId, jti, expiresAt: expDate, revoked: false });
  return token;
}

export async function rotateRefreshToken(oldJti: string, userId: string): Promise<string> {
  await RefreshTokenModel.updateOne({ jti: oldJti, userId }, { $set: { revoked: true } });
  return issueRefreshToken(userId);
}
