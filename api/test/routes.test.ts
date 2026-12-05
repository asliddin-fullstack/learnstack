import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => {
  const fn = () => vi.fn();
  const prisma = {
    user: { upsert: fn(), findUnique: fn(), findUniqueOrThrow: fn(), update: fn() },
    lessonProgress: { create: fn(), findMany: fn(), count: fn() },
    taskPass: { create: fn(), update: fn(), findMany: fn(), count: fn() },
    quizResult: { create: fn(), findUniqueOrThrow: fn(), update: fn(), findMany: fn() },
    cardReview: { createMany: fn(), findMany: fn(), findUnique: fn(), update: fn(), count: fn() },
    userBadge: { findMany: fn(), createMany: fn() },
    activity: { upsert: fn(), findMany: fn() },
    $transaction: vi.fn(),
  };
  return { prisma };
});
vi.mock('../src/db.js', () => db);

const google = vi.hoisted(() => ({ verifyIdToken: vi.fn() }));
vi.mock('google-auth-library', () => ({
  OAuth2Client: class {
    verifyIdToken = google.verifyIdToken;
  },
}));

const { createApp } = await import('../src/app.js');
const { signSession } = await import('../src/lib/session.js');

const app = createApp();
const user = { id: 'u1', googleId: 'g1', email: 'ada@example.com', name: 'Ada', avatarUrl: null, xp: 0, currentStreak: 0, longestStreak: 0, lastActiveDate: null, cardsReviewed: 0 };
const cookie = `rm_session=${signSession('u1')}`;
const dup = Object.assign(new Error('Unique constraint failed'), { code: 'P2002' });

beforeEach(() => {
  vi.clearAllMocks();
  const p = db.prisma;
  p.$transaction.mockImplementation(async (cb: (tx: unknown) => unknown) => cb(p));
  p.user.findUniqueOrThrow.mockResolvedValue(user);
  p.user.findUnique.mockResolvedValue(user);
  p.lessonProgress.findMany.mockResolvedValue([]);
  p.taskPass.count.mockResolvedValue(0);
  p.userBadge.findMany.mockResolvedValue([]);
});

describe('auth', () => {
  it('rejects requests without a session', async () => {
    const res = await request(app).get('/api/progress');
    expect(res.status).toBe(401);
  });

  it('rejects a tampered session cookie', async () => {
    const res = await request(app).get('/api/auth/me').set('Cookie', cookie.slice(0, -2) + 'xx');
    expect(res.status).toBe(401);
  });

  it('signs in with a verified Google token and sets an httpOnly cookie', async () => {
    google.verifyIdToken.mockResolvedValue({ getPayload: () => ({ sub: 'g1', email: 'ada@example.com', email_verified: true, name: 'Ada' }) });
    db.prisma.user.upsert.mockResolvedValue(user);
    const res = await request(app).post('/api/auth/google').send({ credential: 'token' });
    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({ id: 'u1', name: 'Ada', email: 'ada@example.com', avatarUrl: null });
    const setCookie = String(res.headers['set-cookie']);
    expect(setCookie).toMatch(/rm_session=/);
    expect(setCookie).toMatch(/HttpOnly/i);
    expect(setCookie).toMatch(/SameSite=Lax/i);
  });

  it('refuses an invalid Google token', async () => {
    google.verifyIdToken.mockRejectedValue(new Error('bad'));
    const res = await request(app).post('/api/auth/google').send({ credential: 'token' });
    expect(res.status).toBe(401);
    expect(db.prisma.user.upsert).not.toHaveBeenCalled();
  });

  it('refuses unverified Google emails', async () => {
    google.verifyIdToken.mockResolvedValue({ getPayload: () => ({ sub: 'g1', email: 'ada@example.com', email_verified: false }) });
    const res = await request(app).post('/api/auth/google').send({ credential: 'token' });
    expect(res.status).toBe(401);
  });

  it('dev login is disabled unless DEV_LOGIN=true', async () => {
    const res = await request(app).post('/api/auth/dev').send({});
    expect(res.status).toBe(404);
  });

  it('rejects non-JSON writes (CSRF guard)', async () => {
    const res = await request(app).post('/api/auth/logout').set('Cookie', cookie).type('form').send('a=1');
    expect(res.status).toBe(415);
  });
});

describe('learning', () => {
  it('awards lesson XP once and queues its flashcards', async () => {
    db.prisma.lessonProgress.create.mockResolvedValueOnce({});
    const first = await request(app).post('/api/progress/css/box-model/complete').set('Cookie', cookie).send({});
    expect(first.status).toBe(200);
    expect(first.body.xpGained).toBe(40);
    expect(db.prisma.cardReview.createMany).toHaveBeenCalledWith(expect.objectContaining({ skipDuplicates: true }));
    expect(db.prisma.user.update).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ xp: { increment: 40 } }) }));

    db.prisma.lessonProgress.create.mockRejectedValueOnce(dup);
    const again = await request(app).post('/api/progress/css/box-model/complete').set('Cookie', cookie).send({});
    expect(again.body).toMatchObject({ xpGained: 0, alreadyDone: true });
  });

  it('404s on unknown lessons and tasks', async () => {
    expect((await request(app).post('/api/progress/css/nope/complete').set('Cookie', cookie).send({})).status).toBe(404);
    expect((await request(app).post('/api/tasks/attempt').set('Cookie', cookie).send({ taskId: 'x/y/z', passed: true, code: {} })).status).toBe(404);
  });

  it('awards task XP only on the first pass', async () => {
    const body = { taskId: 'css/box-model/spacing', passed: true, code: { css: '.box{}' } };
    db.prisma.taskPass.create.mockResolvedValueOnce({});
    expect((await request(app).post('/api/tasks/attempt').set('Cookie', cookie).send(body)).body.xpGained).toBe(15);
    db.prisma.taskPass.create.mockRejectedValueOnce(dup);
    expect((await request(app).post('/api/tasks/attempt').set('Cookie', cookie).send(body)).body).toMatchObject({ xpGained: 0, alreadyPassed: true });
  });

  it('scores quizzes on the server and gives XP only for the first attempt', async () => {
    const { getLesson } = await import('../src/lib/content.js');
    const answers = getLesson('css/box-model')!.quiz.map((q) => q.answer);
    db.prisma.quizResult.create.mockResolvedValueOnce({});
    const first = await request(app).post('/api/quiz/css/box-model').set('Cookie', cookie).send({ answers });
    expect(first.body).toMatchObject({ score: answers.length, total: answers.length, xpGained: answers.length * 5 });

    db.prisma.quizResult.create.mockRejectedValueOnce(dup);
    db.prisma.quizResult.findUniqueOrThrow.mockResolvedValueOnce({ id: 'q1', bestScore: 1 });
    const retry = await request(app).post('/api/quiz/css/box-model').set('Cookie', cookie).send({ answers });
    expect(retry.body.xpGained).toBe(0);
    expect(db.prisma.quizResult.update).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ bestScore: answers.length }) }));
  });

  it('validates request bodies', async () => {
    const res = await request(app).post('/api/cards/review').set('Cookie', cookie).send({ cardId: 'x', grade: 2 });
    expect(res.status).toBe(400);
  });
});
