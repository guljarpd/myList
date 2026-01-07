import request from 'supertest';
import { createApp } from '../../src/app';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { MovieModel } from '../../src/models/movie';
import { TVShowModel } from '../../src/models/tvshow';
import { MyListItemModel } from '../../src/models/myListItem';
let token: string;
let userIdForToken: string;

let app: ReturnType<typeof createApp>;
let mongod: MongoMemoryServer;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await mongoose.connect(uri);
  app = createApp();

  const signup = await request(app)
    .post('/api/auth/signup')
    .send({ name: 'User', email: 'user@example.com', password: 'pass12345' });
  token = signup.body.token;
  userIdForToken = signup.body.userId;

  await MovieModel.create({
    id: 'm1',
    title: 'Action Blast',
    description: 'Explosions everywhere',
    genres: ['Action'],
    releaseDate: new Date('2024-01-01'),
    director: 'Jane',
    actors: ['A', 'B']
  });

  await TVShowModel.create({
    id: 't1',
    title: 'Space Saga',
    description: 'SciFi epic',
    genres: ['SciFi'],
    episodes: [
      {
        episodeNumber: 1,
        seasonNumber: 1,
        releaseDate: new Date('2022-01-01'),
        director: 'Zed',
        actors: ['X', 'Y']
      }
    ]
  });
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

test('Add to My List and prevent duplicates', async () => {
  const userId = 'user-123';
  const res1 = await request(app)
    .post('/api/my-list')
    .set('Authorization', `Bearer ${token}`)
    .send({ contentId: 'm1', contentType: 'movie' });
  expect(res1.status).toBe(201);

  const res2 = await request(app)
    .post('/api/my-list')
    .set('Authorization', `Bearer ${token}`)
    .send({ contentId: 'm1', contentType: 'movie' });
  expect(res2.status).toBe(409);
});

test('Remove from My List', async () => {
  await MyListItemModel.create({ userId: userIdForToken, contentId: 't1', contentType: 'tvshow' });

  const res = await request(app).delete('/api/my-list/t1').set('Authorization', `Bearer ${token}`);
  expect(res.status).toBe(204);
});

test('List My Items with pagination and performance', async () => {
  const userId = userIdForToken;
  const items = Array.from({ length: 30 }, (_v, i) => ({
    userId,
    contentId: `m${i + 100}`,
    contentType: 'movie' as const
  }));
  await MyListItemModel.insertMany(items);

  const start = Date.now();
  const res = await request(app).get('/api/my-list?limit=20').set('Authorization', `Bearer ${token}`);
  const duration = Date.now() - start;
  expect(res.status).toBe(200);
  expect(res.body.items.length).toBe(20);
  expect(duration).toBeLessThan(50); // allow some overhead in CI

  const nextCursor = res.body.nextCursor;
  expect(nextCursor).toBeTruthy();

  const res2 = await request(app)
    .get(`/api/my-list?limit=20&cursor=${encodeURIComponent(nextCursor)}`)
    .set('Authorization', `Bearer ${token}`);
  expect(res2.status).toBe(200);
  expect(res2.body.items.length).toBe(11);
});

test('Add validates content existence', async () => {
  const res = await request(app)
    .post('/api/my-list')
    .set('Authorization', `Bearer ${token}`)
    .send({ contentId: 'unknown', contentType: 'movie' });
  expect(res.status).toBe(404);
});

test('Unauthorized returns 401', async () => {
  const res = await request(app).get('/api/my-list?limit=10');
  expect(res.status).toBe(401);
});

test('Invalid payload returns 400', async () => {
  const res = await request(app)
    .post('/api/my-list')
    .set('Authorization', `Bearer ${token}`)
    .send({ contentId: 'm1' });
  expect(res.status).toBe(400);
});
