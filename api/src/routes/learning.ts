import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { cardIn, getCard, getLesson, getTask, localized, quizCardId, requestLocale } from '../lib/content.js';
import { addDays, localDate } from '../lib/dates.js';
import { HttpError, isUniqueViolation } from '../lib/errors.js';
import { requireAuth, uid } from '../middleware/auth.js';
import { BADGES, XP, levelFromXp, reward, visibleStreak } from '../services/gamification.js';
import { checkQuestion, scoreQuiz } from '../services/quiz.js';
import { sm2 } from '../services/srs.js';

export const learningRouter = Router();

const lessonParams = z.object({ course: z.string().max(60), lesson: z.string().max(80) });

// Public: instant feedback for one question, so visitors can try a quiz before signing up.
// It stores nothing and gives no XP (the signed-in submit below does that). Still rate-limited per IP by apiLimiter.
learningRouter.post('/quiz/:course/:lesson/check', async (req, res) => {
  const lesson = lessonOr404(req.params);
  const { index, answer } = z.object({ index: z.number().int().min(0).max(49), answer: z.number().int().min(0).max(20) }).parse(req.body);
  const result = checkQuestion(localized(lesson.id, requestLocale(req)) ?? lesson, index, answer);
  if (!result) throw new HttpError(404, 'No such question');
  res.json(result);
});

// Everything below needs a session.
learningRouter.use(requireAuth);

function lessonOr404(params: unknown) {
  const { course, lesson } = lessonParams.parse(params);
  const found = getLesson(`${course}/${lesson}`);
  if (!found) throw new HttpError(404, 'Lesson not found');
  return found;
}

/** Everything the dashboard header needs. */
learningRouter.get('/me/stats', async (req, res) => {
  const userId = uid(req);
  const today = localDate(req);
  const [user, badges, activity, dueCards, lessonsCompleted] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId } }),
    prisma.userBadge.findMany({ where: { userId }, orderBy: { earnedAt: 'asc' } }),
    prisma.activity.findMany({ where: { userId, date: { gte: addDays(today, -370) } }, select: { date: true, xp: true } }),
    prisma.cardReview.count({ where: { userId, dueAt: { lte: new Date() } } }),
    prisma.lessonProgress.count({ where: { userId } }),
  ]);
  if (!user) throw new HttpError(401, 'Not signed in');
  const earned = new Map(badges.map((b) => [b.badgeKey, b.earnedAt]));
  res.json({
    xp: user.xp,
    coins: user.coins,
    ...levelFromXp(user.xp),
    streak: visibleStreak(user.lastActiveDate, today, user.currentStreak),
    longestStreak: user.longestStreak,
    activeToday: user.lastActiveDate === today,
    cardsReviewed: user.cardsReviewed,
    lessonsCompleted,
    dueCards,
    activity,
    badges: BADGES.map((b) => ({ ...b, earnedAt: earned.get(b.key) ?? null })),
  });
});

learningRouter.get('/progress', async (req, res) => {
  const userId = uid(req);
  const [lessons, tasks, quizzes] = await Promise.all([
    prisma.lessonProgress.findMany({ where: { userId }, select: { lessonId: true } }),
    prisma.taskPass.findMany({ where: { userId }, select: { taskId: true } }),
    prisma.quizResult.findMany({ where: { userId }, select: { lessonId: true, bestScore: true, total: true } }),
  ]);
  res.json({
    lessons: lessons.map((l) => l.lessonId),
    tasks: tasks.map((t) => t.taskId),
    quizzes: Object.fromEntries(quizzes.map((q) => [q.lessonId, { bestScore: q.bestScore, total: q.total }])),
  });
});

learningRouter.post('/progress/:course/:lesson/complete', async (req, res) => {
  const lesson = lessonOr404(req.params);
  const userId = uid(req);
  try {
    await prisma.lessonProgress.create({ data: { userId, lessonId: lesson.id } });
  } catch (e) {
    if (isUniqueViolation(e)) return res.json({ xpGained: 0, newBadges: [], alreadyDone: true });
    throw e;
  }
  // Completing a lesson puts its flashcards into the review queue.
  if (lesson.cards.length) {
    await prisma.cardReview.createMany({ data: lesson.cards.map((c) => ({ userId, cardId: c.id })), skipDuplicates: true });
  }
  res.json(await reward(userId, lesson.xp, localDate(req)));
});

const codeSchema = z.object({ html: z.string().max(20_000), css: z.string().max(20_000), js: z.string().max(20_000), py: z.string().max(20_000), sql: z.string().max(20_000) }).partial();

const squash = (s: string | undefined) => (s ?? '').replace(/\s+/g, '');

/** True when the submitted files are the untouched starter code (ignoring whitespace); a missing file counts as unchanged. */
export function isStarterCode(task: { html?: string; css?: string; js?: string; py?: string; sql?: string }, code: { html?: string; css?: string; js?: string; py?: string; sql?: string }) {
  return (['html', 'css', 'js', 'py', 'sql'] as const).every((f) => squash(code[f] ?? task[f]) === squash(task[f]));
}

// Tests run in the learner's browser (running their code on the server would need a real sandboxed browser), so a
// pass is self-reported. Two guards: the starter code is verified to fail, so a "pass" with it is always rejected, and
// the passing code is stored, so scripts/audit-task-passes.mjs can re-run passes offline in headless Chrome.
// Fine for XP; not enough for certificates.
learningRouter.post('/tasks/attempt', async (req, res) => {
  const { taskId, passed, code } = z.object({ taskId: z.string().max(200), passed: z.boolean(), code: codeSchema }).parse(req.body);
  const found = getTask(taskId);
  if (!found) throw new HttpError(404, 'Task not found');
  if (!passed) return res.json({ xpGained: 0, newBadges: [] });
  if (isStarterCode(found.task, code)) throw new HttpError(422, 'The starter code does not pass the checks');
  const userId = uid(req);
  try {
    await prisma.taskPass.create({ data: { userId, taskId, code } });
  } catch (e) {
    if (isUniqueViolation(e)) {
      await prisma.taskPass.update({ where: { userId_taskId: { userId, taskId } }, data: { code } });
      return res.json({ xpGained: 0, newBadges: [], alreadyPassed: true });
    }
    throw e;
  }
  res.json(await reward(userId, XP.task, localDate(req)));
});

learningRouter.post('/quiz/:course/:lesson', async (req, res) => {
  const lesson = lessonOr404(req.params);
  const { answers } = z.object({ answers: z.array(z.number().int().min(-1).max(20)).max(50) }).parse(req.body);
  if (!lesson.quiz.length) throw new HttpError(404, 'This lesson has no quiz');
  const result = scoreQuiz(localized(lesson.id, requestLocale(req)) ?? lesson, answers);
  const userId = uid(req);
  let firstAttempt = true;
  try {
    await prisma.quizResult.create({ data: { userId, lessonId: lesson.id, bestScore: result.score, total: result.total } });
  } catch (e) {
    if (!isUniqueViolation(e)) throw e;
    firstAttempt = false;
    const prev = await prisma.quizResult.findUniqueOrThrow({ where: { userId_lessonId: { userId, lessonId: lesson.id } } });
    await prisma.quizResult.update({
      where: { id: prev.id },
      data: { bestScore: Math.max(prev.bestScore, result.score), total: result.total, attempts: { increment: 1 } },
    });
  }
  // Missed questions go into the review queue as flashcards (already-queued ones keep their schedule).
  const missed = result.results.flatMap((r, i) => (r.correct ? [] : [quizCardId(lesson.id, i)]));
  if (missed.length) {
    await prisma.cardReview.createMany({ data: missed.map((cardId) => ({ userId, cardId })), skipDuplicates: true });
  }
  // XP only for the first attempt, so retrying until perfect isn't farmed.
  const gained = firstAttempt ? result.score * XP.quizCorrect : 0;
  res.json({ ...result, ...(await reward(userId, gained, localDate(req))) });
});

learningRouter.get('/cards/due', async (req, res) => {
  const limit = z.coerce.number().int().min(1).max(50).default(20).parse(req.query.limit);
  const rows = await prisma.cardReview.findMany({
    where: { userId: uid(req), dueAt: { lte: new Date() } },
    orderBy: { dueAt: 'asc' },
    take: limit,
  });
  const locale = requestLocale(req);
  const cards = rows.flatMap((r) => {
    const found = getCard(r.cardId);
    if (!found) return [];
    const text = localized(found.lesson.id, locale);
    const card = (text && cardIn(text, r.cardId)) ?? found.card;
    const fromQuiz = r.cardId.includes('#q');
    return [{ id: r.cardId, q: card.q, a: card.a, lessonId: found.lesson.id, lessonTitle: text?.title ?? found.lesson.title, fromQuiz }];
  });
  res.json({ cards });
});

learningRouter.post('/cards/review', async (req, res) => {
  const { cardId, grade } = z.object({ cardId: z.string().max(200), grade: z.union([z.literal(1), z.literal(3), z.literal(4), z.literal(5)]) }).parse(req.body);
  const userId = uid(req);
  const row = await prisma.cardReview.findUnique({ where: { userId_cardId: { userId, cardId } } });
  if (!row) throw new HttpError(404, 'Card not in your review queue');
  await prisma.cardReview.update({ where: { id: row.id }, data: sm2(row, grade) });
  await prisma.user.update({ where: { id: userId }, data: { cardsReviewed: { increment: 1 } } });
  res.json(await reward(userId, XP.card, localDate(req)));
});
