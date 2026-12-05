import { createApp } from './app.js';
import { prisma } from './db.js';
import { env } from './env.js';

const server = createApp().listen(env.PORT, () => console.log(`API listening on http://localhost:${env.PORT}`));

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  });
}
