export interface CourseLessonEntry {
  slug: string;
  n: string; // "3.5"
  title: string;
  kind: 'lesson' | 'practice';
  standard: boolean;
}

export interface Course {
  slug: string;
  n: number;
  title: string;
  source: string;
  lessons: CourseLessonEntry[];
}

export interface TaskTest {
  name: string;
  /** Body of a function run inside the preview iframe; returns truthy when passing. */
  code: string;
}

export interface Task {
  id: string; // "css/box-model/spacing"
  title: string;
  prompt: string;
  html?: string;
  css?: string;
  js?: string;
  focus?: 'html' | 'css' | 'js';
  /** Reference answer: shown on request after a failed run, and used to verify the tests. */
  solution?: { html?: string; css?: string; js?: string };
  tests: TaskTest[];
}

export interface QuizQuestion {
  q: string;
  options: string[];
  answer: number;
  explain?: string;
}

export interface Card {
  id: string; // "css/box-model#0"
  q: string;
  a: string;
}

export interface Lesson {
  id: string; // "css/box-model"
  course: string;
  slug: string;
  n: string;
  index: number;
  title: string;
  summary: string;
  minutes: number;
  xp: number;
  stub: boolean;
  kind: 'lesson' | 'practice';
  standard: boolean;
  tasks: Task[];
  quiz: QuizQuestion[];
  cards: Card[];
  takeaways: string[];
  body: string;
}

export function contentDir(): string;
export function loadCatalog(): Course[];
export function loadLesson(courseSlug: string, lessonSlug: string): Lesson | null;
export function loadAllLessons(): Map<string, Lesson>;
export function neighbours(id: string): { prev: string | null; next: string | null };
