import { Router } from 'express';
import { OAuth2Client } from 'google-auth-library';
import { z } from 'zod';
import { prisma } from '../db.js';
import { devLoginEnabled, env } from '../env.js';
import { HttpError } from '../lib/errors.js';
import { SESSION_COOKIE, sessionCookieOptions, signSession } from '../lib/session.js';
import { requireAuth, uid } from '../middleware/auth.js';
import { authLimiter } from '../middleware/security.js';

export const authRouter = Router();
const google = new OAuth2Client(env.GOOGLE_CLIENT_ID);

export const publicUser = (u: { id: string; name: string; email: string; avatarUrl: string | null }) => ({
  id: u.id, name: u.name, email: u.email, avatarUrl: u.avatarUrl,
});

authRouter.post('/google', authLimiter, async (req, res) => {
  const { credential } = z.object({ credential: z.string().min(1).max(4096) }).parse(req.body);
  let payload;
  try {
    payload = (await google.verifyIdToken({ idToken: credential, audience: env.GOOGLE_CLIENT_ID })).getPayload();
  } catch {
    throw new HttpError(401, 'Google sign-in could not be verified');
  }
  if (!payload?.sub || !payload.email || !payload.email_verified) throw new HttpError(401, 'Google account email is not verified');

  const profile = { email: payload.email, name: payload.name ?? payload.email.split('@')[0], avatarUrl: payload.picture ?? null };
  const user = await prisma.user.upsert({
    where: { googleId: payload.sub },
    create: { googleId: payload.sub, ...profile },
    update: profile,
  });
  res.cookie(SESSION_COOKIE, signSession(user.id), sessionCookieOptions).json({ user: publicUser(user) });
});

// Local development only: sign in without Google.
authRouter.post('/dev', authLimiter, async (req, res) => {
  if (!devLoginEnabled) throw new HttpError(404, 'Not found');
  const { name } = z.object({ name: z.string().trim().min(1).max(40).default('Dev Learner') }).parse(req.body ?? {});
  const email = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '.')}@dev.local`;
  const user = await prisma.user.upsert({
    where: { googleId: `dev:${email}` },
    create: { googleId: `dev:${email}`, email, name },
    update: {},
  });
  res.cookie(SESSION_COOKIE, signSession(user.id), sessionCookieOptions).json({ user: publicUser(user) });
});

authRouter.get('/me', requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: uid(req) } });
  if (!user) throw new HttpError(401, 'Not signed in');
  res.json({ user: publicUser(user) });
});

authRouter.post('/logout', (_req, res) => {
  const { maxAge, ...opts } = sessionCookieOptions;
  res.clearCookie(SESSION_COOKIE, opts).json({ ok: true });
});
