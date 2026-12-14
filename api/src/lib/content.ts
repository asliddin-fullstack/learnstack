import { LOCALES, loadAllLessons, loadCatalog, type Card, type Lesson, type Locale, type Task } from '@learnstack/content';
import type { Request } from 'express';

/** Id of the review card made from a missed quiz question: lesson id + "#q" + question index. */
export const quizCardId = (lessonId: string, index: number) => `${lessonId}#q${index}`;

/** A quiz question turned into a flashcard: the question on the front, the right answer (and why) on the back. */
function quizCard(lesson: Lesson, index: number): Card | null {
  const q = lesson.quiz[index];
  if (!q) return null;
  const right = q.options[q.answer];
  return { id: quizCardId(lesson.id, index), q: q.q, a: q.explain ? `${right} — ${q.explain}` : right };
}

/** A card's text from a (possibly translated) lesson: a regular card or a quiz-question card. */
export function cardIn(lesson: Lesson, cardId: string): Card | null {
  const m = /#q(\d+)$/.exec(cardId);
  return m ? quizCard(lesson, Number(m[1])) : lesson.cards.find((c) => c.id === cardId) ?? null;
}

const lessons = loadAllLessons();
const tasks = new Map<string, { task: Task; lesson: Lesson }>();
const cards = new Map<string, { card: Card; lesson: Lesson }>();
for (const lesson of lessons.values()) {
  for (const task of lesson.tasks) tasks.set(task.id, { task, lesson });
  for (const card of lesson.cards) cards.set(card.id, { card, lesson });
  lesson.quiz.forEach((_, i) => {
    const card = quizCard(lesson, i);
    if (card) cards.set(card.id, { card, lesson });
  });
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
