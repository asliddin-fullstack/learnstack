import 'server-only';
import { loadAllLessons, loadCatalog, loadLesson, neighbours, type Lesson } from '@learnstack/content';
import { localePath, type Locale } from '@/i18n/config';

export { loadCatalog, loadLesson, loadAllLessons };

/** Lesson data safe to send to the browser: quiz answers stay on the server. */
export function publicLesson(lesson: Lesson) {
  const { body, quiz, ...rest } = lesson;
  return { ...rest, quiz: quiz.map(({ q, options }) => ({ q, options })) };
}
export type PublicLesson = ReturnType<typeof publicLesson>;

/** Slim catalog for client components: course → lesson ids/titles, in the page language. */
export function catalogSummary(locale: Locale) {
  const all = loadAllLessons(locale);
  return loadCatalog(locale).map((c) => ({
    slug: c.slug,
    n: c.n,
    title: c.title,
    optional: Boolean(c.optional),
    track: c.track,
    lessons: c.lessons.map((l) => {
      const lesson = all.get(`${c.slug}/${l.slug}`)!;
      return { id: lesson.id, slug: l.slug, n: l.n, title: lesson.title, kind: l.kind, minutes: lesson.minutes, stub: lesson.stub };
    }),
  }));
}
export type CatalogSummary = ReturnType<typeof catalogSummary>;

export function lessonNav(id: string, locale: Locale) {
  const { prev, next } = neighbours(id);
  const all = loadAllLessons(locale);
  const link = (lid: string | null) => (lid ? { href: localePath(locale, `/learn/${lid}`), title: all.get(lid)!.title } : null);
  return { prev: link(prev), next: link(next) };
}
