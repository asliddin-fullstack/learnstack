import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => {
  const fn = () => vi.fn();
  const prisma = {
    user: { upsert: fn(), findUnique: fn(), findUniqueOrThrow: fn(), update: fn(), updateMany: fn(), count: fn(), aggregate: fn(), findMany: fn() },
    userItem: { create: fn(), findMany: fn(), findUnique: fn() },
    lessonProgress: { create: fn(), findMany: fn(), count: fn(), groupBy: fn() },
    taskPass: { create: fn(), update: fn(), findMany: fn(), count: fn() },
    quizResult: { create: fn(), findUniqueOrThrow: fn(), update: fn(), findMany: fn(), aggregate: fn(), groupBy: fn() },
    cardReview: { createMany: fn(), findMany: fn(), findUnique: fn(), update: fn(), count: fn() },
    userBadge: { findMany: fn(), createMany: fn() },
    activity: { upsert: fn(), findMany: fn(), groupBy: fn() },
    $transaction: vi.fn(),
    $queryRaw: vi.fn(),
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

describe('health and request ids', () => {
  it('reports readiness from the database', async () => {
    db.prisma.$queryRaw.mockResolvedValueOnce([{ '?column?': 1 }]);
    expect((await request(app).get('/api/health/ready')).body).toMatchObject({ ok: true, db: 'up' });
    db.prisma.$queryRaw.mockRejectedValueOnce(new Error('connection refused'));
    const down = await request(app).get('/api/health/ready');
    expect(down.status).toBe(503);
    expect(down.body).toMatchObject({ ok: false, db: 'down' });
  });

  it('tags every response with a request id, keeping a sane incoming one', async () => {
    const fresh = await request(app).get('/api/health');
    expect(fresh.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
    const kept = await request(app).get('/api/health').set('X-Request-Id', 'trace-12345678');
    expect(kept.headers['x-request-id']).toBe('trace-12345678');
    const junk = await request(app).get('/api/health').set('X-Request-Id', '<script>');
    expect(junk.headers['x-request-id']).not.toBe('<script>');
  });

  it('returns the request id with a 500 so bug reports can be matched to logs', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    db.prisma.lessonProgress.count.mockRejectedValueOnce(new Error('db exploded'));
    db.prisma.cardReview.count.mockResolvedValue(0);
    db.prisma.activity.findMany.mockResolvedValue([]);
    const res = await request(app).get('/api/me/stats').set('Cookie', cookie);
    expect(res.status).toBe(500);
    expect(res.body.requestId).toBe(res.headers['x-request-id']);
    expect(spy.mock.calls[0][0]).toContain(res.body.requestId);
    spy.mockRestore();
  });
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

  it('reports the session without an error for visitors', async () => {
    expect((await request(app).get('/api/auth/session')).body).toEqual({ user: null });
    expect((await request(app).get('/api/auth/session').set('Cookie', cookie.slice(0, -2) + 'xx')).body).toEqual({ user: null });
    const res = await request(app).get('/api/auth/session').set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(res.body.user).toBeTruthy();
  });

  it('signs in with a verified Google token and sets an httpOnly cookie', async () => {
    google.verifyIdToken.mockResolvedValue({ getPayload: () => ({ sub: 'g1', email: 'ada@example.com', email_verified: true, name: 'Ada' }) });
    db.prisma.user.upsert.mockResolvedValue(user);
    const res = await request(app).post('/api/auth/google').send({ credential: 'token' });
    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({ id: 'u1', name: 'Ada', email: 'ada@example.com', avatarUrl: null, photoUrl: null, avatarColor: null, bio: '', isAdmin: false, coins: 0, equipped: { avatar: null, frame: null, background: null, title: null } });
    const setCookie = String(res.headers['set-cookie']);
    expect(setCookie).toMatch(/rm_session=/);
    expect(setCookie).toMatch(/HttpOnly/i);
    expect(setCookie).toMatch(/SameSite=Lax/i);
  });

  it('keeps a chosen display name when Google sign-in refreshes the profile', async () => {
    google.verifyIdToken.mockResolvedValue({ getPayload: () => ({ sub: 'g1', email: 'ada@example.com', email_verified: true, name: 'Ada Lovelace' }) });
    db.prisma.user.upsert.mockResolvedValue({ ...user, name: 'Ada Lovelace', displayName: 'Countess' });
    const res = await request(app).post('/api/auth/google').send({ credential: 'token' });
    expect(res.body.user.name).toBe('Countess');
    const update = db.prisma.user.upsert.mock.calls[0][0].update;
    expect(update).not.toHaveProperty('displayName');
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
    expect(db.prisma.user.update).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ xp: { increment: 40 }, coins: { increment: 40 } }) }));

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

  it('rejects a pass reported with the untouched starter code', async () => {
    const { getTask } = await import('../src/lib/content.js');
    const task = getTask('css/box-model/spacing')!.task;
    const starter = { html: task.html, css: `  ${task.css}\n`, js: task.js }; // whitespace changes don't count
    for (const code of [starter, {}]) {
      const res = await request(app).post('/api/tasks/attempt').set('Cookie', cookie).send({ taskId: task.id, passed: true, code });
      expect(res.status).toBe(422);
    }
    expect(db.prisma.taskPass.create).not.toHaveBeenCalled();
  });

  it('treats Python starter code the same way, and accepts edited Python', async () => {
    const { getTask } = await import('../src/lib/content.js');
    const task = getTask('python/functions/orders-and-discounts')!.task;
    const send = (code: object) => request(app).post('/api/tasks/attempt').set('Cookie', cookie).send({ taskId: task.id, passed: true, code });
    expect((await send({ py: `${task.py}\n\n` })).status).toBe(422);
    expect(db.prisma.taskPass.create).not.toHaveBeenCalled();
    expect((await send({ py: (task.solution as { py: string }).py })).status).toBe(200);
    expect(db.prisma.taskPass.create).toHaveBeenCalledOnce();
  });

  it('rejects untouched SQL starter code too', async () => {
    const { getTask } = await import('../src/lib/content.js');
    const task = getTask('sql/joins/orders-per-customer')!.task;
    const res = await request(app).post('/api/tasks/attempt').set('Cookie', cookie).send({ taskId: task.id, passed: true, code: { sql: ` ${task.sql}` } });
    expect(res.status).toBe(422);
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
    expect(db.prisma.cardReview.createMany).not.toHaveBeenCalled(); // nothing missed, nothing queued
  });

  it('queues missed quiz questions as review cards and serves them translated', async () => {
    const { getLesson } = await import('../src/lib/content.js');
    const quiz = getLesson('css/box-model')!.quiz;
    const answers = quiz.map((q, i) => (i === 1 ? (q.answer + 1) % q.options.length : q.answer));
    db.prisma.quizResult.create.mockResolvedValueOnce({});
    await request(app).post('/api/quiz/css/box-model').set('Cookie', cookie).send({ answers });
    expect(db.prisma.cardReview.createMany).toHaveBeenCalledWith({ data: [{ userId: 'u1', cardId: 'css/box-model#q1' }], skipDuplicates: true });

    db.prisma.cardReview.findMany.mockResolvedValue([{ cardId: 'css/box-model#q1', dueAt: new Date(0) }]);
    const en = await request(app).get('/api/cards/due').set('Cookie', cookie);
    expect(en.body.cards[0]).toMatchObject({ id: 'css/box-model#q1', q: quiz[1].q, fromQuiz: true });
    expect(en.body.cards[0].a.startsWith(quiz[1].options[quiz[1].answer])).toBe(true);
    const ru = await request(app).get('/api/cards/due').set('Cookie', cookie).set('X-Lang', 'ru');
    expect(ru.body.cards[0].q).not.toBe(quiz[1].q);
  });

  it('checks one quiz question without recording anything, signed in or not', async () => {
    const { getLesson } = await import('../src/lib/content.js');
    const q = getLesson('css/box-model')!.quiz[0];
    const wrong = (q.answer + 1) % q.options.length;
    const ok = await request(app).post('/api/quiz/css/box-model/check').set('Cookie', cookie).send({ index: 0, answer: q.answer });
    expect(ok.body).toEqual({ correct: true, answer: q.answer, explain: q.explain ?? null });
    const no = await request(app).post('/api/quiz/css/box-model/check').set('Cookie', cookie).send({ index: 0, answer: wrong });
    expect(no.body.correct).toBe(false);
    expect((await request(app).post('/api/quiz/css/box-model/check').set('Cookie', cookie).send({ index: 49, answer: 0 })).status).toBe(404);
    expect((await request(app).post('/api/quiz/css/box-model/check').set('Cookie', cookie).send({ index: -1, answer: 0 })).status).toBe(400);
    // Public, so visitors can try a quiz; it still records nothing.
    expect((await request(app).post('/api/quiz/css/box-model/check').send({ index: 0, answer: q.answer })).body.correct).toBe(true);
    expect(db.prisma.quizResult.create).not.toHaveBeenCalled();
  });

  it('validates request bodies', async () => {
    const res = await request(app).post('/api/cards/review').set('Cookie', cookie).send({ cardId: 'x', grade: 2 });
    expect(res.status).toBe(400);
  });
});

describe('profile', () => {
  it('requires a session', async () => {
    const res = await request(app).patch('/api/auth/me').send({ bio: 'hi' });
    expect(res.status).toBe(401);
  });

  it('updates name, bio and avatar colour', async () => {
    db.prisma.user.update.mockImplementation(async ({ data }: { data: object }) => ({ ...user, avatarUrl: 'https://x/p.png', ...data }));
    const res = await request(app).patch('/api/auth/me').set('Cookie', cookie).send({ displayName: '  Ada L. ', bio: 'Learning full-stack', avatarColor: 'sky' });
    expect(res.status).toBe(200);
    expect(db.prisma.user.update).toHaveBeenCalledWith({ where: { id: 'u1' }, data: { displayName: 'Ada L.', bio: 'Learning full-stack', avatarColor: 'sky' } });
    expect(res.body.user).toMatchObject({ name: 'Ada L.', bio: 'Learning full-stack', avatarColor: 'sky', avatarUrl: null, photoUrl: 'https://x/p.png' });
  });

  it('rejects bad input', async () => {
    for (const body of [{ displayName: '' }, { bio: 'x'.repeat(161) }, { avatarColor: 'neon' }, { email: 'evil@example.com' }]) {
      const res = await request(app).patch('/api/auth/me').set('Cookie', cookie).send(body);
      expect(res.status).toBe(400);
    }
    expect(db.prisma.user.update).not.toHaveBeenCalled();
  });

  it('null display name falls back to the Google name', async () => {
    db.prisma.user.update.mockImplementation(async ({ data }: { data: object }) => ({ ...user, ...data }));
    const res = await request(app).patch('/api/auth/me').set('Cookie', cookie).send({ displayName: null });
    expect(res.body.user.name).toBe('Ada');
  });
});

describe('progress after a syllabus change', () => {
  it('skips review cards of lessons that no longer exist', async () => {
    const due = new Date(0);
    db.prisma.cardReview.findMany.mockResolvedValue([
      { cardId: 'react/demo-day#0', dueAt: due },
      { cardId: 'css/box-model#0', dueAt: due },
    ]);
    const res = await request(app).get('/api/cards/due').set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(res.body.cards.map((c: { id: string }) => c.id)).toEqual(['css/box-model#0']);
  });

  it('still reports stats when completed lessons were removed', async () => {
    db.prisma.lessonProgress.count.mockResolvedValue(2);
    db.prisma.cardReview.count.mockResolvedValue(0);
    db.prisma.activity.findMany.mockResolvedValue([]);
    const res = await request(app).get('/api/me/stats').set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(res.body.lessonsCompleted).toBe(2);
  });
});

describe('admin analytics', () => {
  const boss = { ...user, email: 'Boss@Example.com' };

  it('is invisible to signed-in learners who are not admins', async () => {
    const res = await request(app).get('/api/admin/stats').set('Cookie', cookie);
    expect(res.status).toBe(404);
    expect(db.prisma.user.count).not.toHaveBeenCalled();
  });

  it('requires a session', async () => {
    const res = await request(app).get('/api/admin/stats');
    expect(res.status).toBe(401);
  });

  it('flags admins on /auth/me, case-insensitively', async () => {
    expect((await request(app).get('/api/auth/me').set('Cookie', cookie)).body.user.isAdmin).toBe(false);
    db.prisma.user.findUnique.mockResolvedValue(boss);
    expect((await request(app).get('/api/auth/me').set('Cookie', cookie)).body.user.isAdmin).toBe(true);
  });

  it('returns zero-filled daily series and ranked lessons for admins', async () => {
    const p = db.prisma;
    p.user.findUnique.mockResolvedValue(boss);
    p.user.count.mockResolvedValue(3);
    p.user.aggregate.mockResolvedValue({ _sum: { xp: 900, cardsReviewed: 40 } });
    p.user.findMany.mockResolvedValueOnce([{ createdAt: new Date() }]).mockResolvedValueOnce([
      { id: 'u2', name: 'Bo', displayName: null, createdAt: new Date(), xp: 50, lastActiveDate: null, _count: { lessons: 2 } },
    ]);
    p.lessonProgress.count.mockResolvedValue(5);
    p.quizResult.aggregate.mockResolvedValue({ _count: 2, _sum: { attempts: 3 } });
    p.taskPass.count.mockResolvedValue(1);
    p.activity.groupBy.mockImplementation(async (args: { by: string[] }) =>
      args.by[0] === 'date' ? [{ date: '2026-12-09', _count: { userId: 2 }, _sum: { xp: 120 } }] : [{ userId: 'u1' }, { userId: 'u2' }]);
    p.lessonProgress.groupBy.mockResolvedValue([
      { lessonId: 'css/box-model', _count: { lessonId: 1 } },
      { lessonId: 'html/forms-inputs', _count: { lessonId: 4 } },
      { lessonId: 'gone/removed-lesson', _count: { lessonId: 9 } },
    ]);
    p.quizResult.groupBy.mockResolvedValue([
      { lessonId: 'css/box-model', _count: { lessonId: 2 }, _sum: { bestScore: 3, total: 6 } },
      { lessonId: 'html/forms-inputs', _count: { lessonId: 1 }, _sum: { bestScore: 3, total: 3 } },
      { lessonId: 'gone/removed-lesson', _count: { lessonId: 5 }, _sum: { bestScore: 0, total: 5 } },
      { lessonId: 'html/how-it-works', _count: { lessonId: 1 }, _sum: { bestScore: 2, total: 3 } },
    ]);

    const res = await request(app).get('/api/admin/stats').set('Cookie', cookie).set('X-Local-Date', new Date().toISOString().slice(0, 10));
    expect(res.status).toBe(200);
    expect(res.body.totals).toMatchObject({ users: 3, active7: 2, lessonsDone: 5, quizAttempts: 3, cardsReviewed: 40 });
    expect(res.body.days).toHaveLength(30);
    expect(res.body.topLessons[0]).toMatchObject({ id: 'html/forms-inputs', count: 4 });
    expect(res.body.hardestQuizzes[0]).toMatchObject({ id: 'css/box-model', avgPct: 50 });
    // Removed lessons are left out; a moved lesson shows under its new id and title.
    const ids = [...res.body.topLessons, ...res.body.hardestQuizzes].map((r: { id: string }) => r.id);
    expect(ids).not.toContain('gone/removed-lesson');
    expect(res.body.hardestQuizzes.find((q: { id: string }) => q.id === 'cs-fundamentals/how-it-works')?.title).not.toContain('/');
    expect(res.body.recentUsers[0]).toMatchObject({ name: 'Bo', lessons: 2 });
    expect(res.body.recentUsers[0].email).toBeUndefined();
  });
});

describe('shop', () => {
  const rich = { ...user, coins: 1000 };
  beforeEach(() => {
    db.prisma.user.findUnique.mockResolvedValue(rich);
    db.prisma.userItem.findMany.mockResolvedValue([]);
  });

  it('shows the balance, owned items and equipped slots', async () => {
    db.prisma.userItem.findMany.mockResolvedValue([{ itemId: 'avatar-duck' }]);
    const res = await request(app).get('/api/shop').set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ coins: 1000, owned: ['avatar-duck'], user: { equipped: { avatar: null, frame: null } } });
  });

  it('charges the item price with a guarded decrement', async () => {
    db.prisma.userItem.create.mockResolvedValue({});
    db.prisma.user.updateMany.mockResolvedValue({ count: 1 });
    const res = await request(app).post('/api/shop/buy').set('Cookie', cookie).send({ itemId: 'avatar-duck' });
    expect(res.status).toBe(200);
    expect(db.prisma.user.updateMany).toHaveBeenCalledWith({ where: { id: 'u1', coins: { gte: 150 } }, data: { coins: { decrement: 150 } } });
  });

  it('refuses when the learner cannot afford it', async () => {
    db.prisma.userItem.create.mockResolvedValue({});
    db.prisma.user.updateMany.mockResolvedValue({ count: 0 });
    const res = await request(app).post('/api/shop/buy').set('Cookie', cookie).send({ itemId: 'avatar-brain' });
    expect(res.status).toBe(400);
  });

  it('refuses to sell the same item twice', async () => {
    db.prisma.userItem.create.mockRejectedValue(dup);
    const res = await request(app).post('/api/shop/buy').set('Cookie', cookie).send({ itemId: 'avatar-duck' });
    expect(res.status).toBe(409);
    expect(db.prisma.user.updateMany).not.toHaveBeenCalled();
  });

  it('404s on unknown items', async () => {
    const res = await request(app).post('/api/shop/buy').set('Cookie', cookie).send({ itemId: 'avatar-nope' });
    expect(res.status).toBe(404);
  });

  it('equips only owned items of the right kind, and unequips with null', async () => {
    db.prisma.userItem.findUnique.mockResolvedValueOnce(null);
    expect((await request(app).post('/api/shop/equip').set('Cookie', cookie).send({ kind: 'frame', itemId: 'frame-gold' })).status).toBe(403);
    expect((await request(app).post('/api/shop/equip').set('Cookie', cookie).send({ kind: 'avatar', itemId: 'frame-gold' })).status).toBe(400);

    db.prisma.userItem.findUnique.mockResolvedValueOnce({ id: 'i1' });
    db.prisma.user.update.mockResolvedValue(rich);
    expect((await request(app).post('/api/shop/equip').set('Cookie', cookie).send({ kind: 'frame', itemId: 'frame-gold' })).status).toBe(200);
    expect(db.prisma.user.update).toHaveBeenLastCalledWith({ where: { id: 'u1' }, data: { equippedFrame: 'frame-gold' } });

    expect((await request(app).post('/api/shop/equip').set('Cookie', cookie).send({ kind: 'frame', itemId: null })).status).toBe(200);
    expect(db.prisma.user.update).toHaveBeenLastCalledWith({ where: { id: 'u1' }, data: { equippedFrame: null } });
  });
});
