import request from 'supertest';
import { createApp } from '../../src/app';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let app: ReturnType<typeof createApp>;
let mongod: MongoMemoryServer;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await mongoose.connect(uri);
  app = createApp();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

test('Signup returns token and requires fields', async () => {
  const resMissing = await request(app).post('/api/auth/signup').send({ email: 'x@example.com' });
  expect(resMissing.status).toBe(400);

  const res = await request(app)
    .post('/api/auth/signup')
    .send({ name: 'Test', email: 'x@example.com', password: 'secret123' });
  expect(res.status).toBe(201);
  expect(res.body.token).toBeTruthy();

  const resDup = await request(app)
    .post('/api/auth/signup')
    .send({ name: 'Test', email: 'x@example.com', password: 'secret123' });
  expect(resDup.status).toBe(409);
});

test('Login returns token and validates credentials', async () => {
  const resBad = await request(app).post('/api/auth/login').send({ email: 'x@example.com' });
  expect(resBad.status).toBe(400);

  const resInvalid = await request(app)
    .post('/api/auth/login')
    .send({ email: 'nope@example.com', password: 'invalidpass' });
  expect(resInvalid.status).toBe(401);

  const res = await request(app)
    .post('/api/auth/login')
    .send({ email: 'x@example.com', password: 'secret123' });
  expect(res.status).toBe(200);
  expect(res.body.token).toBeTruthy();
});
