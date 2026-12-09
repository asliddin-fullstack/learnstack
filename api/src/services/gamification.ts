import { prisma } from '../db.js';
import { addDays } from '../lib/dates.js';
import { catalog } from '../lib/content.js';

export const XP = { task: 15, quizCorrect: 5, card: 2 } as const;

/** Level n starts at 50·n·(n−1) XP: 0, 100, 300, 600, 1000, 1500… */
export function levelFromXp(xp: number) {
  let level = 1;
  while (50 * (level + 1) * level <= xp) level++;
  return { level, floor: 50 * level * (level - 1), next: 50 * (level + 1) * level };
}

export function nextStreak(lastActive: string | null, today: string, current: number): number {
  if (lastActive === today) return current;
  if (lastActive === addDays(today, -1)) return current + 1;
  return 1;
}

/** Streak to display: it is broken once a whole day has been missed. */
export function visibleStreak(lastActive: string | null, today: string, current: number): number {
  return lastActive === today || lastActive === addDays(today, -1) ? current : 0;
}

export async function awardXp(userId: string, amount: number, today: string) {
  if (amount <= 0) return;
  await prisma.$transaction(async (tx) => {
    const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
    const streak = nextStreak(user.lastActiveDate, today, user.currentStreak);
    await tx.user.update({
      where: { id: userId },
      data: {
        xp: { increment: amount },
        coins: { increment: amount },
        currentStreak: streak,
        longestStreak: Math.max(user.longestStreak, streak),
        lastActiveDate: today,
      },
    });
    await tx.activity.upsert({
      where: { userId_date: { userId, date: today } },
      create: { userId, date: today, xp: amount },
      update: { xp: { increment: amount } },
    });
  });
}

export interface BadgeDef {
  key: string;
  title: string;
  description: string;
}

interface BadgeContext {
  xp: number;
  longestStreak: number;
  cardsReviewed: number;
  lessons: Set<string>;
  tasks: number;
}

const RULES: (BadgeDef & { earned: (c: BadgeContext) => boolean })[] = [
  { key: 'first-lesson', title: 'First step', description: 'Complete your first lesson', earned: (c) => c.lessons.size >= 1 },
  { key: 'first-task', title: 'Hello, world', description: 'Pass your first code task', earned: (c) => c.tasks >= 1 },
  { key: 'ten-lessons', title: 'On the road', description: 'Complete 10 lessons', earned: (c) => c.lessons.size >= 10 },
  { key: 'course-complete', title: 'Course finisher', description: 'Complete every lesson in a course', earned: (c) => catalog.some((course) => course.lessons.every((l) => c.lessons.has(`${course.slug}/${l.slug}`))) },
  { key: 'streak-7', title: 'Seven days', description: 'Keep a 7-day streak', earned: (c) => c.longestStreak >= 7 },
  { key: 'streak-30', title: 'Habit formed', description: 'Keep a 30-day streak', earned: (c) => c.longestStreak >= 30 },
  { key: 'cards-50', title: 'Good memory', description: 'Review 50 flashcards', earned: (c) => c.cardsReviewed >= 50 },
  { key: 'xp-1000', title: 'Four digits', description: 'Earn 1,000 XP', earned: (c) => c.xp >= 1000 },
];

export const BADGES: BadgeDef[] = RULES.map(({ earned, ...b }) => b);

/** Grants any newly satisfied badges and returns them. */
export async function evaluateBadges(userId: string): Promise<BadgeDef[]> {
  const [user, lessons, tasks, owned] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId } }),
    prisma.lessonProgress.findMany({ where: { userId }, select: { lessonId: true } }),
    prisma.taskPass.count({ where: { userId } }),
    prisma.userBadge.findMany({ where: { userId }, select: { badgeKey: true } }),
  ]);
  const ctx: BadgeContext = { ...user, lessons: new Set(lessons.map((l) => l.lessonId)), tasks };
  const have = new Set(owned.map((b) => b.badgeKey));
  const fresh = RULES.filter((r) => !have.has(r.key) && r.earned(ctx));
  if (fresh.length) {
    await prisma.userBadge.createMany({ data: fresh.map((b) => ({ userId, badgeKey: b.key })), skipDuplicates: true });
  }
  return fresh.map(({ earned, ...b }) => b);
}

/** Award XP, then report what changed, in the shape every XP-earning endpoint returns. */
export async function reward(userId: string, amount: number, today: string) {
  await awardXp(userId, amount, today);
  return { xpGained: Math.max(0, amount), newBadges: amount > 0 ? await evaluateBadges(userId) : [] };
}
