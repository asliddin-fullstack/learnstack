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
import { apiLimiter, requestLog, requireJson } from './middleware/security.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', env.TRUST_PROXY); // proxy hops in front of the API, so req.ip is the learner, not a proxy
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(compression());
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  if (process.env.NODE_ENV !== 'test') app.use(requestLog);

  app.get('/api/health', (_req, res) => res.json({ ok: true }));
  app.use('/api', apiLimiter, requireJson);
  app.use('/api/auth', authRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/shop', shopRouter);
  app.use('/api', learningRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
