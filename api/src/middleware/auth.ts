import type { NextFunction, Request, Response } from 'express';
import { SESSION_COOKIE, verifySession } from '../lib/session.js';
import { HttpError } from '../lib/errors.js';

declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const userId = verifySession(req.cookies?.[SESSION_COOKIE]);
  if (!userId) return next(new HttpError(401, 'Not signed in'));
  req.userId = userId;
  next();
}

/** userId after requireAuth has run. */
export const uid = (req: Request) => req.userId as string;
