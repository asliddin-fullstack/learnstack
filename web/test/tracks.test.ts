import { describe, expect, it, vi } from 'vitest';

vi.mock('@/i18n/I18nProvider', () => ({ useI18n: () => ({}) }));
const { trackStats } = await import('@/components/learn/TrackProgress');

const lesson = (id: string) => ({ id, slug: id, n: '1.1', title: id, kind: 'lesson' as const, minutes: 5, stub: false });
const course = (slug: string, track: 'frontend' | 'ml', ids: string[]) =>
  ({ slug, n: 1, title: slug, optional: false, track, lessons: ids.map((i) => lesson(`${slug}/${i}`)) });

describe('trackStats', () => {
  it('counts lessons, finished courses and quiz accuracy per track, in track order', () => {
    const catalog = [course('ml1', 'ml', ['a']), course('html', 'frontend', ['a', 'b']), course('css', 'frontend', ['a'])];
    const stats = trackStats(catalog as never, {
      lessons: ['html/a', 'html/b'],
      tasks: [],
      quizzes: { 'html/a': { bestScore: 2, total: 3 }, 'css/a': { bestScore: 3, total: 3 } },
    });
    expect(stats).toEqual([
      { track: 'frontend', lessons: 3, lessonsDone: 2, courses: 2, coursesDone: 1, accuracy: 83 },
      { track: 'ml', lessons: 1, lessonsDone: 0, courses: 1, coursesDone: 0, accuracy: null },
    ]);
  });
});
