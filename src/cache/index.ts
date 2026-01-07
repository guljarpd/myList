import { LRUCache } from 'lru-cache';
import Redis from 'ioredis';
let RedisMock: any;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  RedisMock = require('ioredis-mock');
} catch {
  RedisMock = null;
}
import { config } from '../config/env';

type CacheKey = string;

const lru = new LRUCache<CacheKey, string>({
  max: 10000,
  ttl: 1000 * 60, // 60s
  allowStale: false
});

let redis: Redis | null = null;
if (config.redisUrl) {
  if (config.redisUrl.startsWith('mock://') && RedisMock) {
    redis = new RedisMock();
  } else {
    redis = new Redis(config.redisUrl);
  }
}

export function getRedisClient(): Redis | null {
  return redis;
}

export async function cacheGet(key: CacheKey): Promise<string | null> {
  if (redis) {
    const v = await redis.get(key);
    return v;
  }
  return lru.get(key) ?? null;
}

export async function cacheSet(key: CacheKey, value: string, ttlMs: number): Promise<void> {
  if (redis) {
    await redis.set(key, value, 'PX', ttlMs);
    return;
  }
  lru.set(key, value, { ttl: ttlMs });
}

export async function cacheDel(key: CacheKey): Promise<void> {
  if (redis) {
    await redis.del(key);
    return;
  }
  lru.delete(key);
}

export function makeListKey(userId: string, cursor: string | null, limit: number): string {
  return `mylist:${userId}:cursor:${cursor ?? 'null'}:limit:${limit}`;
}
