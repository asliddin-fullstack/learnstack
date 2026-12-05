import type { NextFunction, Request, Response } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { SESSION_COOKIE, verifySession } from '../lib/session.js';
import { HttpError } from '../lib/errors.js';

// Signed-in users are limited per account (many learners can share one school/office IP).
const userOrIp = (req: Request) => {
  const userId = verifySession(req.cookies?.[SESSION_COOKIE]);
  return userId ? `u:${userId}` : `ip:${ipKeyGenerator(req.ip ?? '')}`;
};

export const apiLimiter = rateLimit({ windowMs: 5 * 60_000, limit: 600, keyGenerator: userOrIp, standardHeaders: 'draft-8', legacyHeaders: false });
export const authLimiter = rateLimit({ windowMs: 15 * 60_000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false });

/**
 * CSRF guard: state-changing requests must be JSON. Cross-site HTML forms can't send
 * application/json without a CORS preflight, which this API never approves.
 */
export function requireJson(req: Request, _res: Response, next: NextFunction) {
  if (req.method !== 'GET' && req.method !== 'HEAD' && !req.is('application/json')) {
    return next(new HttpError(415, 'Content-Type must be application/json'));
  }
  next();
}

export function requestLog(req: Request, res: Response, next: NextFunction) {
  const start = performance.now();
  res.on('finish', () => {
    console.log(JSON.stringify({ level: 'info', method: req.method, path: req.path, status: res.statusCode, ms: Math.round(performance.now() - start) }));
  });
  next();
}
