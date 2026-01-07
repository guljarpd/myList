import mongoose from 'mongoose';
import { config } from '../config/env';

export async function connectMongo(): Promise<typeof mongoose> {
  mongoose.set('strictQuery', true);
  return mongoose.connect(config.mongoUri, {
    maxPoolSize: 20,
    serverSelectionTimeoutMS: 5000
  });
}

export async function disconnectMongo(): Promise<void> {
  await mongoose.disconnect();
}

