import { describe, expect, it, vi } from 'vitest';
import { levelFromXp, nextStreak, visibleStreak } from '../src/services/gamification.js';
import { scoreQuiz } from '../src/services/quiz.js';
import { sm2 } from '../src/services/srs.js';
import { getLesson } from '../src/lib/content.js';
import { addDays } from '../src/lib/dates.js';
import { startKeepAwake } from '../src/lib/keepAwake.js';

describe('sm2', () => {
  const fresh = { easeFactor: 2.5, intervalDays: 0, repetitions: 0 };
  const now = new Date('2026-01-01T00:00:00Z');

  it('schedules 1 day, then 6 days, then interval × ease', () => {
    const a = sm2(fresh, 4, now);
    expect(a.intervalDays).toBe(1);
    const b = sm2(a, 4, now);
    expect(b.intervalDays).toBe(6);
    const c = sm2(b, 4, now);
    expect(c.intervalDays).toBe(Math.round(6 * b.easeFactor));
    expect(c.dueAt.getTime()).toBe(now.getTime() + c.intervalDays * 86_400_000);
  });

  it('a failed card resets and comes back in 10 minutes', () => {
    const r = sm2({ easeFactor: 2.5, intervalDays: 15, repetitions: 4 }, 1, now);
    expect(r.repetitions).toBe(0);
    expect(r.dueAt.getTime() - now.getTime()).toBe(10 * 60_000);
  });

  it('ease never drops below 1.3', () => {
    let s = { ...fresh };
    for (let i = 0; i < 20; i++) s = sm2(s, 1, now);
    expect(s.easeFactor).toBe(1.3);
  });
});

describe('levels and streaks', () => {
  it('maps XP to levels at 0, 100, 300, 600', () => {
    expect(levelFromXp(0)).toEqual({ level: 1, floor: 0, next: 100 });
    expect(levelFromXp(99).level).toBe(1);
    expect(levelFromXp(100).level).toBe(2);
    expect(levelFromXp(300)).toEqual({ level: 3, floor: 300, next: 600 });
  });

  it('continues, keeps or resets the streak', () => {
    const today = '2026-03-10';
    expect(nextStreak(null, today, 0)).toBe(1);
    expect(nextStreak(today, today, 5)).toBe(5);
    expect(nextStreak(addDays(today, -1), today, 5)).toBe(6);
    expect(nextStreak(addDays(today, -2), today, 5)).toBe(1);
  });

  it('rolls over month ends', () => {
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(nextStreak('2026-02-28', '2026-03-01', 3)).toBe(4);
  });

  it('shows a broken streak as 0', () => {
    expect(visibleStreak('2026-03-08', '2026-03-10', 9)).toBe(0);
    expect(visibleStreak('2026-03-09', '2026-03-10', 9)).toBe(9);
  });
});

describe('quiz scoring', () => {
  it('scores against the server-side answer key', () => {
    const lesson = getLesson('css/box-model')!;
    const correct = lesson.quiz.map((q) => q.answer);
    expect(scoreQuiz(lesson, correct).score).toBe(lesson.quiz.length);
    const wrong = correct.map((a) => (a + 1) % 2);
    const r = scoreQuiz(lesson, wrong);
    expect(r.total).toBe(lesson.quiz.length);
    expect(r.results.every((x, i) => x.correct === (wrong[i] === correct[i]))).toBe(true);
  });
});

describe('keep-awake', () => {
  it('stays off without a public URL or when disabled', () => {
    expect(startKeepAwake({ url: undefined })).toBeNull();
    expect(startKeepAwake({ url: 'https://x.onrender.com', enabled: false })).toBeNull();
  });

  it('pings /api/health/ready on every interval and logs failures', async () => {
    vi.useFakeTimers();
    const fetchFn = vi.fn()
      .mockResolvedValueOnce(new Response('{}', { status: 200 }))
      .mockResolvedValueOnce(new Response('{}', { status: 503 }));
    const log = vi.fn();
    const stop = startKeepAwake({ url: 'https://x.onrender.com/', intervalMs: 1000, fetchFn, log })!;

    await vi.advanceTimersByTimeAsync(999);
    expect(fetchFn).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(fetchFn).toHaveBeenCalledWith('https://x.onrender.com/api/health/ready', expect.anything());
    expect(log).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1000);
    expect(log).toHaveBeenCalledWith(expect.stringContaining('503'));

    stop();
    await vi.advanceTimersByTimeAsync(5000);
    expect(fetchFn).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });
});
