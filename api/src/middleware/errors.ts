import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { HttpError } from '../lib/errors.js';

export function notFound(_req: Request, _res: Response, next: NextFunction) {
  next(new HttpError(404, 'Not found'));
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    return res.status(400).json({ error: 'Invalid request', details: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })) });
  }
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, ...(err.details ? { details: err.details } : {}) });
  }
  // body-parser errors (malformed JSON, too large) carry a status
  const status = (err as { status?: number }).status;
  if (status && status >= 400 && status < 500) return res.status(status).json({ error: (err as Error).message });
  const id = res.locals.requestId as string | undefined;
  console.error(JSON.stringify({ level: 'error', id, method: req.method, path: req.path, message: (err as Error)?.message, stack: (err as Error)?.stack }));
  // The id lets a learner's bug report be matched to this log line.
  res.status(500).json({ error: 'Something went wrong', requestId: id });
}
