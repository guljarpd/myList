import { config } from './config/env';
import { createApp } from './app';
import { connectMongo } from './db/mongo';

async function main() {
  await connectMongo();
  const app = createApp();
  app.listen(config.port, () => {
    console.log(`Server listening on http://localhost:${config.port}`);
  });
}

main().catch(() => {
  // no comments
  process.exit(1);
});
