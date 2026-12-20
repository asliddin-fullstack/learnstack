import { Router } from 'express';
import { OAuth2Client } from 'google-auth-library';
import { z } from 'zod';
import { prisma } from '../db.js';
import { devLoginEnabled, env, isAdminEmail } from '../env.js';
import { HttpError } from '../lib/errors.js';
import { SESSION_COOKIE, sessionCookieOptions, signSession, verifySession } from '../lib/session.js';
import { requireAuth, uid } from '../middleware/auth.js';
import { authLimiter } from '../middleware/security.js';

export const authRouter = Router();
const google = new OAuth2Client(env.GOOGLE_CLIENT_ID);

export const AVATAR_COLORS = ['sage', 'sky', 'amber', 'rose', 'violet', 'slate'] as const;

type UserRow = {
  id: string; name: string; email: string; avatarUrl: string | null; displayName?: string | null; bio?: string | null; avatarColor?: string | null;
  coins?: number; equippedAvatar?: string | null; equippedFrame?: string | null; equippedBackground?: string | null; equippedTitle?: string | null;
};
export const publicUser = (u: UserRow) => ({
  id: u.id,
  name: u.displayName || u.name,
  email: u.email,
  // An initials colour hides the Google photo; 'photo' (or nothing) shows it when there is one.
  avatarUrl: u.avatarColor && u.avatarColor !== 'photo' ? null : u.avatarUrl,
  photoUrl: u.avatarUrl,
  avatarColor: u.avatarColor ?? null,
  bio: u.bio ?? '',
  isAdmin: isAdminEmail(u.email),
  coins: u.coins ?? 0,
  // Shop items the learner has equipped (ids from content/shop.js), drawn by the web app.
  equipped: {
    avatar: u.equippedAvatar ?? null,
    frame: u.equippedFrame ?? null,
    background: u.equippedBackground ?? null,
    title: u.equippedTitle ?? null,
  },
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

// Who is signed in, without an error for visitors: public lesson pages ask this on every load,
// and a 401 there would show up as a console error for everyone reading without an account.
authRouter.get('/session', async (req, res) => {
  const userId = verifySession(req.cookies?.[SESSION_COOKIE]);
  const user = userId ? await prisma.user.findUnique({ where: { id: userId } }) : null;
  res.json({ user: user ? publicUser(user) : null });
});

authRouter.get('/me', requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: uid(req) } });
  if (!user) throw new HttpError(401, 'Not signed in');
  res.json({ user: publicUser(user) });
});

const profileSchema = z.object({
  displayName: z.string().trim().min(1).max(40).nullable().optional(),
  bio: z.string().trim().max(160).optional(),
  avatarColor: z.enum(['photo', ...AVATAR_COLORS]).optional(),
}).strict();

authRouter.patch('/me', requireAuth, async (req, res) => {
  const { displayName, bio, avatarColor } = profileSchema.parse(req.body);
  const user = await prisma.user.update({
    where: { id: uid(req) },
    data: { displayName, bio: bio === undefined ? undefined : bio || null, avatarColor },
  });
  res.json({ user: publicUser(user) });
});

authRouter.post('/logout', (_req, res) => {
  const { maxAge, ...opts } = sessionCookieOptions;
  res.clearCookie(SESSION_COOKIE, opts).json({ ok: true });
});
