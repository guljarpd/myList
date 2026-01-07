import { MovieModel } from '../models/movie';
import { TVShowModel } from '../models/tvshow';
import { Types } from 'mongoose';

type Cursor = { createdAt: Date; id: string };

function parseCursor(cursor?: string): Cursor | null {
  if (!cursor) return null;
  const [iso, id] = cursor.split('|');
  if (!iso || !id) return null;
  const d = new Date(iso);
  if (isNaN(d.getTime())) return null;
  return { createdAt: d, id };
}

function encodeCursor(d: Date, id: string): string {
  return `${d.toISOString()}|${id}`;
}

export async function listContent(opts: {
  limit?: number;
  cursor?: string;
  type?: 'movie' | 'tvshow' | 'all';
  q?: string;
}): Promise<{ items: Array<{ id: string; title: string; type: 'movie' | 'tvshow' }>; nextCursor: string | null }> {
  const limit = Math.min(Math.max(opts.limit || 20, 1), 100);
  const c = parseCursor(opts.cursor);
  const q = (opts.q || '').trim();
  const titleFilter = q ? { title: { $regex: q, $options: 'i' } } : {};
  const cmp = (a: any, b: any) => {
    const ta = a.createdAt.getTime();
    const tb = b.createdAt.getTime();
    if (ta !== tb) return tb - ta;
    return (b._id as Types.ObjectId).toString().localeCompare((a._id as Types.ObjectId).toString());
  };
  const createdFilter = c
    ? {
        $or: [
          { createdAt: { $lt: c.createdAt } },
          { createdAt: c.createdAt, _id: { $lt: new Types.ObjectId(c.id) } }
        ]
      }
    : {};

  if (opts.type === 'movie') {
    const movies = await MovieModel.find({ ...titleFilter, ...createdFilter })
      .sort({ createdAt: -1, _id: -1 })
      .limit(limit)
      .lean();
    const items = movies.map((m) => ({ id: m.id as string, title: m.title as string, type: 'movie' as const }));
    const last = movies[movies.length - 1];
    const nextCursor = last ? encodeCursor(last.createdAt as Date, String(last._id)) : null;
    return { items, nextCursor };
  }

  if (opts.type === 'tvshow') {
    const tvs = await TVShowModel.find({ ...titleFilter, ...createdFilter })
      .sort({ createdAt: -1, _id: -1 })
      .limit(limit)
      .lean();
    const items = tvs.map((t) => ({ id: t.id as string, title: t.title as string, type: 'tvshow' as const }));
    const last = tvs[tvs.length - 1];
    const nextCursor = last ? encodeCursor(last.createdAt as Date, String(last._id)) : null;
    return { items, nextCursor };
  }

  const movies = await MovieModel.find({ ...titleFilter, ...createdFilter })
    .sort({ createdAt: -1, _id: -1 })
    .limit(limit)
    .lean();
  const tvs = await TVShowModel.find({ ...titleFilter, ...createdFilter })
    .sort({ createdAt: -1, _id: -1 })
    .limit(limit)
    .lean();
  const merged = [...movies.map((m) => ({ ...m, type: 'movie' as const })), ...tvs.map((t) => ({ ...t, type: 'tvshow' as const }))];
  merged.sort(cmp);
  const slice = merged.slice(0, limit);
  const items = slice.map((x) => ({ id: x.id as string, title: x.title as string, type: x.type }));
  const last = slice[slice.length - 1];
  const nextCursor = last ? encodeCursor(last.createdAt as Date, String(last._id)) : null;
  return { items, nextCursor };
}

