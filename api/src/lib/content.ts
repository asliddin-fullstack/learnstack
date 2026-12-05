import { loadAllLessons, loadCatalog, type Card, type Lesson, type Task } from '@learnstack/content';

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
