import 'server-only';
import { loadAllLessons, loadCatalog, loadLesson, neighbours, type Lesson } from '@learnstack/content';

export { loadCatalog, loadLesson, loadAllLessons };

/** Lesson data safe to send to the browser: quiz answers stay on the server. */
export function publicLesson(lesson: Lesson) {
  const { body, quiz, ...rest } = lesson;
  return { ...rest, quiz: quiz.map(({ q, options }) => ({ q, options })) };
}
export type PublicLesson = ReturnType<typeof publicLesson>;

/** Slim catalog for client components: course → lesson ids/titles. */
export function catalogSummary() {
  const all = loadAllLessons();
  return loadCatalog().map((c) => ({
    slug: c.slug,
    n: c.n,
    title: c.title,
    lessons: c.lessons.map((l) => {
      const lesson = all.get(`${c.slug}/${l.slug}`)!;
      return { id: lesson.id, slug: l.slug, n: l.n, title: lesson.title, kind: l.kind, minutes: lesson.minutes, stub: lesson.stub };
    }),
  }));
}
export type CatalogSummary = ReturnType<typeof catalogSummary>;

export function lessonNav(id: string) {
  const { prev, next } = neighbours(id);
  const all = loadAllLessons();
  const link = (lid: string | null) => (lid ? { href: `/learn/${lid}`, title: all.get(lid)!.title } : null);
  return { prev: link(prev), next: link(next) };
}
