import { Router, type NextFunction, type Request, type Response } from 'express';
import { prisma } from '../db.js';
import { isAdminEmail } from '../env.js';
import { catalog, getLesson } from '../lib/content.js';
import { addDays, localDate } from '../lib/dates.js';
import { HttpError } from '../lib/errors.js';
import { requireAuth, uid } from '../middleware/auth.js';

export const adminRouter = Router();

/** Only emails in ADMIN_EMAILS get through; everyone else sees a plain 404, as if the route did not exist. */
async function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  const user = await prisma.user.findUnique({ where: { id: uid(req) }, select: { email: true } });
  if (!user || !isAdminEmail(user.email)) return next(new HttpError(404, 'Not found'));
  next();
}

adminRouter.use(requireAuth, requireAdmin);

const DAYS = 30;
const iso = (d: Date) => d.toISOString().slice(0, 10);

adminRouter.get('/stats', async (req, res) => {
  const today = localDate(req);
  const from = addDays(today, -(DAYS - 1));
  const since = (days: number) => new Date(Date.now() - days * 86_400_000);

  const [
    users, new7, new30, sums, lessonsDone, quizzes, tasksPassed,
    activeToday, active7, active30, daily, signups, lessonGroups, quizGroups, recent,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { createdAt: { gte: since(7) } } }),
    prisma.user.count({ where: { createdAt: { gte: since(30) } } }),
    prisma.user.aggregate({ _sum: { xp: true, cardsReviewed: true } }),
    prisma.lessonProgress.count(),
    prisma.quizResult.aggregate({ _count: true, _sum: { attempts: true } }),
    prisma.taskPass.count(),
    prisma.activity.groupBy({ by: ['userId'], where: { date: today } }),
    prisma.activity.groupBy({ by: ['userId'], where: { date: { gte: addDays(today, -6) } } }),
    prisma.activity.groupBy({ by: ['userId'], where: { date: { gte: from } } }),
    prisma.activity.groupBy({ by: ['date'], where: { date: { gte: from } }, _count: { userId: true }, _sum: { xp: true } }),
    prisma.user.findMany({ where: { createdAt: { gte: new Date(from + 'T00:00:00Z') } }, select: { createdAt: true } }),
    prisma.lessonProgress.groupBy({ by: ['lessonId'], _count: { lessonId: true } }),
    prisma.quizResult.groupBy({ by: ['lessonId'], _count: { lessonId: true }, _sum: { bestScore: true, total: true } }),
    prisma.user.findMany({
      orderBy: { createdAt: 'desc' }, take: 20,
      select: { id: true, name: true, displayName: true, createdAt: true, xp: true, lastActiveDate: true, _count: { select: { lessons: true } } },
    }),
  ]);

  // One row per day, zero-filled, so the chart has no gaps.
  const byDay = new Map(daily.map((d) => [d.date, { active: d._count.userId, xp: d._sum.xp ?? 0 }]));
  const signupsByDay = new Map<string, number>();
  for (const s of signups) signupsByDay.set(iso(s.createdAt), (signupsByDay.get(iso(s.createdAt)) ?? 0) + 1);
  const days = Array.from({ length: DAYS }, (_, i) => {
    const date = addDays(from, i);
    return { date, active: byDay.get(date)?.active ?? 0, xp: byDay.get(date)?.xp ?? 0, signups: signupsByDay.get(date) ?? 0 };
  });

  const MOVED: Record<string, string> = { 'html/how-it-works': 'cs-fundamentals/how-it-works' };
  const current = (id: string) => MOVED[id] ?? id;
  const title = (id: string) => getLesson(current(id))?.title ?? id;
  const exists = (id: string) => !!getLesson(current(id));
  const completions = new Map(lessonGroups.map((g) => [g.lessonId, g._count.lessonId]));
  const topLessons = [...completions].filter(([id]) => exists(id)).sort((a, b) => b[1] - a[1]).slice(0, 15)
    .map(([id, count]) => ({ id, title: title(id), count }));

  const courses = catalog.map((c) => {
    const done = c.lessons.reduce((n, l) => n + (completions.get(`${c.slug}/${l.slug}`) ?? 0), 0);
    return { slug: c.slug, title: c.title, lessons: c.lessons.length, completions: done };
  }).filter((c) => c.completions > 0).sort((a, b) => b.completions - a.completions);

  // Lowest average best score first: the quizzes learners find hardest.
  const hardestQuizzes = quizGroups
    .filter((q) => (q._sum.total ?? 0) > 0 && exists(q.lessonId))
    .map((q) => ({ id: current(q.lessonId), title: title(q.lessonId), takers: q._count.lessonId, avgPct: Math.round(100 * (q._sum.bestScore ?? 0) / (q._sum.total ?? 1)) }))
    .sort((a, b) => a.avgPct - b.avgPct || b.takers - a.takers)
    .slice(0, 10);

  res.json({
    totals: {
      users, new7, new30,
      activeToday: activeToday.length, active7: active7.length, active30: active30.length,
      lessonsDone, quizzesTaken: quizzes._count, quizAttempts: quizzes._sum.attempts ?? 0, tasksPassed,
      cardsReviewed: sums._sum.cardsReviewed ?? 0, xp: sums._sum.xp ?? 0,
    },
    days,
    courses,
    topLessons,
    hardestQuizzes,
    recentUsers: recent.map((u) => ({
      id: u.id, name: u.displayName || u.name, joined: u.createdAt, xp: u.xp, lastActive: u.lastActiveDate, lessons: u._count.lessons,
    })),
  });
});
