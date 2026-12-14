import compression from 'compression';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { env } from './env.js';
import { adminRouter } from './routes/admin.js';
import { shopRouter } from './routes/shop.js';
import { authRouter } from './routes/auth.js';
import { learningRouter } from './routes/learning.js';
import { errorHandler, notFound } from './middleware/errors.js';
import { apiLimiter, requestId, requestLog, requireJson } from './middleware/security.js';
import { prisma } from './db.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', env.TRUST_PROXY); // proxy hops in front of the API, so req.ip is the learner, not a proxy
  app.disable('x-powered-by');
  app.use(requestId);
  app.use(helmet());
  app.use(compression());
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  if (process.env.NODE_ENV !== 'test') app.use(requestLog);

  // Liveness: the process answers. Render's health check uses this, so a slow database never restarts the API.
  app.get('/api/health', (_req, res) => res.json({ ok: true }));
  // Readiness: the database answers within 2 s. For uptime monitors and debugging, not for restarts.
  app.get('/api/health/ready', async (_req, res) => {
    const start = performance.now();
    let timer: NodeJS.Timeout | undefined;
    try {
      const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), 2000); });
      await Promise.race([prisma.$queryRaw`SELECT 1`, timeout]);
      res.json({ ok: true, db: 'up', ms: Math.round(performance.now() - start) });
    } catch (e) {
      res.status(503).json({ ok: false, db: 'down', error: (e as Error).message });
    } finally {
      clearTimeout(timer);
    }
  });
  app.use('/api', apiLimiter, requireJson);
  app.use('/api/auth', authRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/shop', shopRouter);
  app.use('/api', learningRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
