import { connectMongo, disconnectMongo } from '../src/db/mongo';
import { UserModel } from '../src/models/user';
import { MovieModel } from '../src/models/movie';
import { TVShowModel } from '../src/models/tvshow';
import bcrypt from 'bcryptjs';

async function run() {
  await connectMongo();

  await UserModel.deleteMany({});
  await MovieModel.deleteMany({});
  await TVShowModel.deleteMany({});

  await UserModel.create([
    {
      name: 'Alice',
      email: 'alice@example.com',
      passwordHash: await bcrypt.hash('password123', 10),
      preferences: { favoriteGenres: ['Action'], dislikedGenres: [] },
      watchHistory: []
    },
    {
      name: 'Bob',
      email: 'bob@example.com',
      passwordHash: await bcrypt.hash('password123', 10),
      preferences: { favoriteGenres: ['Comedy'], dislikedGenres: [] },
      watchHistory: []
    }
  ]);

  const genres = ['Action', 'Comedy', 'Drama', 'Fantasy', 'Horror', 'Romance', 'SciFi'];
  const movies = Array.from({ length: 50 }, (_v, i) => {
    const n = i + 1;
    const gid = genres[i % genres.length];
    return {
      id: `m${String(n).padStart(3, '0')}`,
      title: `Movie ${n}`,
      description: `Description for Movie ${n}`,
      genres: [gid],
      releaseDate: new Date(Date.now() - n * 86400000),
      director: `Director ${n}`,
      actors: [`Actor ${n}A`, `Actor ${n}B`]
    };
  });
  // Interleave insert order to mix createdAt across movies and tvshows

  const tvshows = Array.from({ length: 50 }, (_v, i) => {
    const n = i + 1;
    const gid = genres[(i + 2) % genres.length];
    const episodes = Array.from({ length: 10 }, (_e, j) => {
      const ep = j + 1;
      const seasonNumber = ep <= 5 ? 1 : 2;
      return {
        episodeNumber: ep,
        seasonNumber,
        releaseDate: new Date(Date.now() - (n * 10 + ep) * 86400000),
        director: `Director T${n}-${ep}`,
        actors: [`Actor T${n}-${ep}A`, `Actor T${n}-${ep}B`]
      };
    });
    return {
      id: `t${String(n).padStart(3, '0')}`,
      title: `TV Show ${n}`,
      description: `Description for TV Show ${n}`,
      genres: [gid],
      episodes
    };
  });
  for (let i = 0; i < 50; i++) {
    // eslint-disable-next-line @typescript-eslint/no-floating-promises
    await MovieModel.create(movies[i]);
    // eslint-disable-next-line @typescript-eslint/no-floating-promises
    await TVShowModel.create(tvshows[i]);
  }

  await disconnectMongo();
}

run().catch(async () => {
  await disconnectMongo();
  process.exit(1);
});
