import { LOCALES, loadAllLessons, loadCatalog, type Card, type Lesson, type Locale, type Task } from '@learnstack/content';
import type { Request } from 'express';

const lessons = loadAllLessons();
const tasks = new Map<string, { task: Task; lesson: Lesson }>();
const cards = new Map<string, { card: Card; lesson: Lesson }>();
for (const lesson of lessons.values()) {
  for (const task of lesson.tasks) tasks.set(task.id, { task, lesson });
  for (const card of lesson.cards) cards.set(card.id, { card, lesson });
}

export const catalog = loadCatalog();
export const getLesson = (id: string) => lessons.get(id);
export const getTask = (id: string) => tasks.get(id);
export const getCard = (id: string) => cards.get(id);
export const courseLessonIds = (courseSlug: string) =>
  catalog.find((c) => c.slug === courseSlug)?.lessons.map((l) => `${courseSlug}/${l.slug}`) ?? [];

/** The learner's language, from the X-Lang header the web app sends. Answer keys never depend on it. */
export function requestLocale(req: Request): Locale {
  const lang = req.get('x-lang');
  return (LOCALES as string[]).includes(lang ?? '') ? (lang as Locale) : 'en';
}

/** The same lesson with its text (quiz explanations, cards, title) in the given language. */
export const localized = (id: string, locale: Locale) => loadAllLessons(locale).get(id);
