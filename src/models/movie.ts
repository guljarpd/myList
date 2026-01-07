import { Schema, model } from 'mongoose';

const MovieSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    genres: { type: [String], default: [] },
    releaseDate: { type: Date, required: true },
    director: { type: String, required: true },
    actors: { type: [String], default: [] }
  },
  { timestamps: true }
);

export const MovieModel = model('Movie', MovieSchema);

