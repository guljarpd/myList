import { Schema, model } from 'mongoose';
import type { Genre } from '../types';

const WatchHistorySchema = new Schema(
  {
    contentId: { type: String, required: true, index: true },
    watchedOn: { type: Date, required: true },
    rating: { type: Number }
  },
  { _id: false }
);

const UserSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, index: true },
    passwordHash: { type: String, required: true },
    username: { type: String },
    preferences: {
      favoriteGenres: { type: [String], default: [] as Genre[] },
      dislikedGenres: { type: [String], default: [] as Genre[] }
    },
    watchHistory: { type: [WatchHistorySchema], default: [] }
  },
  { timestamps: true }
);

export const UserModel = model('User', UserSchema);
