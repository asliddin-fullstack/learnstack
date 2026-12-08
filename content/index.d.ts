export type Track = 'frontend' | 'backend' | 'fullstack' | 'ai' | 'ml' | 'se';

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
  /** Elective course: shown in the route but not needed to finish it. */
  optional?: boolean;
  /** Group shown on the dashboard; courses of one track are contiguous in courses.json. */
  track: Track;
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
  /** Load Tailwind (v4 browser build) in the preview; the CSS tab is then Tailwind CSS (@theme, @apply). */
  tailwind?: boolean;
  /** React lesson: the JS tab is JSX (App.jsx), compiled in the preview; React 19 is importable from 'react' / 'react-dom/client'. */
  react?: boolean;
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
  /** False when shown in English because this locale has no translation yet. */
  translated: boolean;
  tasks: Task[];
  quiz: QuizQuestion[];
  cards: Card[];
  takeaways: string[];
  body: string;
}

export type Locale = 'en' | 'ru' | 'uz';
export const LOCALES: Locale[];
export const DEFAULT_LOCALE: Locale;
export function contentDir(): string;
export function loadCatalog(locale?: string): Course[];
export function loadLesson(courseSlug: string, lessonSlug: string, locale?: string): Lesson | null;
export function loadAllLessons(locale?: string): Map<string, Lesson>;
export function applyTranslation(base: Lesson, data: Record<string, unknown>, body: string): Lesson;
export function neighbours(id: string): { prev: string | null; next: string | null };
