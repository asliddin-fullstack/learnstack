import { createApp } from './app.js';
import { prisma } from './db.js';
import { env } from './env.js';
import { startKeepAwake } from './lib/keepAwake.js';

const server = createApp().listen(env.PORT, () => console.log(`API listening on http://localhost:${env.PORT}`));
console.log(startKeepAwake() ? 'keep-awake: pinging the public URL every 14 minutes' : 'keep-awake: off (no KEEP_AWAKE_URL)');

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  });
}
