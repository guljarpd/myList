import { Schema, model } from 'mongoose';

const EpisodeSchema = new Schema(
  {
    episodeNumber: { type: Number, required: true },
    seasonNumber: { type: Number, required: true },
    releaseDate: { type: Date, required: true },
    director: { type: String, required: true },
    actors: { type: [String], default: [] }
  },
  { _id: false }
);

const TVShowSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    genres: { type: [String], default: [] },
    episodes: { type: [EpisodeSchema], default: [] }
  },
  { timestamps: true }
);

export const TVShowModel = model('TVShow', TVShowSchema);

