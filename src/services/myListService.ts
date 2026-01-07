import type { FilterQuery, Types } from 'mongoose';
import { MyListItemModel } from '../models/myListItem';
import { MovieModel } from '../models/movie';
import { TVShowModel } from '../models/tvshow';
import { cacheDel, cacheGet, cacheSet, makeListKey } from '../cache';
import type { ContentType } from '../types';
type LeanMyListItem = {
  userId: string;
  contentId: string;
  contentType: ContentType;
  createdAt: Date;
  _id: Types.ObjectId;
};

export async function addToMyList(userId: string, contentId: string, contentType: ContentType) {
  if (contentType === 'movie') {
    const exists = await MovieModel.exists({ id: contentId }).lean();
    if (!exists) {
      return { ok: false, error: 'Movie not found' as const };
    }
  } else {
    const exists = await TVShowModel.exists({ id: contentId }).lean();
    if (!exists) {
      return { ok: false, error: 'TVShow not found' as const };
    }
  }

  try {
    const doc = await MyListItemModel.create({ userId, contentId, contentType });
    await cacheDel(makeListKey(userId, null, 20));
    return { ok: true, item: doc };
  } catch (e: unknown) {
    const code = (e as { code?: number })?.code;
    if (code === 11000) {
      return { ok: false, error: 'Already in list' as const };
    }
    return { ok: false, error: 'Internal error' as const };
  }
}

export async function removeFromMyList(userId: string, contentId: string) {
  const res = await MyListItemModel.deleteOne({ userId, contentId });
  await cacheDel(makeListKey(userId, null, 20));
  if (res.deletedCount && res.deletedCount > 0) {
    return { ok: true };
  }
  return { ok: false, error: 'Not found' as const };
}

export async function listMyItems(
  userId: string,
  limit: number,
  cursor?: string | null
): Promise<{
  items: Array<{ contentId: string; contentType: ContentType; addedOn: Date }>;
  nextCursor: string | null;
}> {
  const key = makeListKey(userId, cursor || null, limit);
  const cached = await cacheGet(key);
  if (cached) {
    return JSON.parse(cached);
  }

  const query: FilterQuery<LeanMyListItem> = { userId };
  let cursorCreatedAt: Date | null = null;
  let cursorId: string | null = null;
  if (cursor) {
    const parts = cursor.split('|');
    cursorCreatedAt = new Date(parts[0]);
    cursorId = parts[1] || null;
    if (cursorId) {
      query.$or = [
        { createdAt: { $lt: cursorCreatedAt } },
        { createdAt: cursorCreatedAt, _id: { $lt: cursorId } }
      ];
    } else {
      query.createdAt = { $lt: cursorCreatedAt };
    }
  }

  const docs = await MyListItemModel.find(query)
    .sort({ createdAt: -1, _id: -1 })
    .limit(limit)
    .select({ contentId: 1, contentType: 1, createdAt: 1 })
    .lean();

  const items = docs.map(
    (d: { contentId: string; contentType: ContentType; createdAt: Date }) => ({
      contentId: d.contentId,
      contentType: d.contentType as ContentType,
      addedOn: d.createdAt as Date
    })
  );
  const last = docs[docs.length - 1] as LeanMyListItem;
  const nextCursor =
    docs.length === limit ? `${(last.createdAt as Date).toISOString()}|${String(last._id)}` : null;

  const payload = { items, nextCursor };
  await cacheSet(key, JSON.stringify(payload), 1000 * 30);
  return payload;
}
