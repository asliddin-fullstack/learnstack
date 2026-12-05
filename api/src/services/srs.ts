// SM-2 spaced repetition. Grades: 1 = again, 3 = hard, 4 = good, 5 = easy.
export interface CardState {
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
}

const DAY = 86_400_000;
const RETRY_MS = 10 * 60_000;

export function sm2(prev: CardState, grade: number, now = new Date()): CardState & { dueAt: Date } {
  let { easeFactor, intervalDays, repetitions } = prev;
  if (grade < 3) {
    repetitions = 0;
    intervalDays = 0;
  } else {
    repetitions += 1;
    intervalDays = repetitions === 1 ? 1 : repetitions === 2 ? 6 : Math.round(intervalDays * easeFactor);
  }
  easeFactor = Math.max(1.3, easeFactor + (0.1 - (5 - grade) * (0.08 + (5 - grade) * 0.02)));
  const dueAt = new Date(now.getTime() + (grade < 3 ? RETRY_MS : intervalDays * DAY));
  return { easeFactor: Math.round(easeFactor * 100) / 100, intervalDays, repetitions, dueAt };
}
