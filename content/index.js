// Shared lesson loader used by both the API (answer keys, XP) and the web app (rendering).
//
// Languages: English lives in `courses/<course>/<lesson>.mdx`. A translation lives next to it as
// `<lesson>.<locale>.mdx` and holds TEXT ONLY (title, summary, body, takeaways, quiz wording, task wording,
// test names, cards). Code, tests and quiz answer keys always come from the English file, so languages
// can never disagree about what is correct. `i18n/<locale>.json` translates course and lesson titles,
// so navigation is localized even before a lesson body is.
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';

export const LOCALES = ['en', 'ru', 'uz'];
export const DEFAULT_LOCALE = 'en';

export function contentDir() {
  return process.env.CONTENT_DIR || path.resolve(process.cwd(), '..', 'content');
}

const normalize = (locale) => (LOCALES.includes(locale) ? locale : DEFAULT_LOCALE);

let baseCatalog = null;
const catalogCache = new Map();
const lessonsCache = new Map();
const titlesCache = new Map();

/** Course/lesson title translations: { courses: { slug: title }, lessons: { "course/lesson": title } }. */
function titles(locale) {
  if (!titlesCache.has(locale)) {
    const file = path.join(contentDir(), 'i18n', `${locale}.json`);
    titlesCache.set(locale, locale !== DEFAULT_LOCALE && fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { courses: {}, lessons: {} });
  }
  return titlesCache.get(locale);
}

/** @returns {import('./index').Course[]} */
export function loadCatalog(locale = DEFAULT_LOCALE) {
  locale = normalize(locale);
  if (!baseCatalog) baseCatalog = JSON.parse(fs.readFileSync(path.join(contentDir(), 'courses.json'), 'utf8'));
  if (!catalogCache.has(locale)) {
    const t = titles(locale);
    catalogCache.set(locale, baseCatalog.map((c) => ({
      ...c,
      title: t.courses?.[c.slug] ?? c.title,
      lessons: c.lessons.map((l) => ({ ...l, title: t.lessons?.[`${c.slug}/${l.slug}`] ?? l.title })),
    })));
  }
  return catalogCache.get(locale);
}

/** @returns {import('./index').Lesson | null} */
export function loadLesson(courseSlug, lessonSlug, locale = DEFAULT_LOCALE) {
  return loadAllLessons(locale).get(`${courseSlug}/${lessonSlug}`) ?? null;
}

function readEnglish() {
  const map = new Map();
  for (const course of loadCatalog(DEFAULT_LOCALE)) {
    course.lessons.forEach((entry, index) => {
      const file = path.join(contentDir(), 'courses', course.slug, `${entry.slug}.mdx`);
      if (!fs.existsSync(file)) throw new Error(`Missing lesson file: ${file}`);
      const { data, content } = matter(fs.readFileSync(file, 'utf8'));
      const id = `${course.slug}/${entry.slug}`;
      map.set(id, {
        id,
        course: course.slug,
        slug: entry.slug,
        n: entry.n,
        index,
        title: data.title ?? entry.title,
        summary: data.summary ?? '',
        minutes: data.minutes ?? 8,
        xp: data.xp ?? 20,
        stub: Boolean(data.stub),
        kind: entry.kind,
        standard: entry.standard,
        translated: true,
        tasks: (data.tasks ?? []).map((t) => ({ ...t, id: `${id}/${t.id}`, tests: t.tests ?? [] })),
        quiz: data.quiz ?? [],
        cards: (data.cards ?? []).map((c, i) => ({ ...c, id: `${id}#${i}` })),
        takeaways: data.takeaways ?? [],
        body: content,
      });
    });
  }
  return map;
}

const at = (arr, i) => (Array.isArray(arr) && arr[i] && typeof arr[i] === 'object' ? arr[i] : {});

/** Overlay a translation's text onto the English lesson, item by item. Missing pieces stay English. */
export function applyTranslation(base, data, body) {
  return {
    ...base,
    title: data.title ?? base.title,
    summary: data.summary ?? base.summary,
    takeaways: Array.isArray(data.takeaways) ? data.takeaways : base.takeaways,
    body,
    translated: true,
    quiz: base.quiz.map((q, i) => {
      const t = at(data.quiz, i);
      return { ...q, q: t.q ?? q.q, options: Array.isArray(t.options) && t.options.length === q.options.length ? t.options : q.options, explain: t.explain ?? q.explain };
    }),
    tasks: base.tasks.map((task, i) => {
      const t = at(data.tasks, i);
      return { ...task, title: t.title ?? task.title, prompt: t.prompt ?? task.prompt, tests: task.tests.map((x, j) => ({ ...x, name: t.tests?.[j] ?? x.name })) };
    }),
    cards: base.cards.map((c, i) => {
      const t = at(data.cards, i);
      return { ...c, q: t.q ?? c.q, a: t.a ?? c.a };
    }),
  };
}

/** @returns {Map<string, import('./index').Lesson>} */
export function loadAllLessons(locale = DEFAULT_LOCALE) {
  locale = normalize(locale);
  if (lessonsCache.has(locale)) return lessonsCache.get(locale);
  let map;
  if (locale === DEFAULT_LOCALE) {
    map = readEnglish();
  } else {
    const t = titles(locale);
    map = new Map();
    for (const [id, base] of loadAllLessons(DEFAULT_LOCALE)) {
      const file = path.join(contentDir(), 'courses', base.course, `${base.slug}.${locale}.mdx`);
      if (fs.existsSync(file)) {
        const { data, content } = matter(fs.readFileSync(file, 'utf8'));
        map.set(id, applyTranslation(base, data, content));
      } else {
        map.set(id, { ...base, title: t.lessons?.[id] ?? base.title, translated: false });
      }
    }
  }
  lessonsCache.set(locale, map);
  return map;
}

/** Previous/next lesson ids across the whole route. */
export function neighbours(id) {
  const ids = [...loadAllLessons(DEFAULT_LOCALE).keys()];
  const i = ids.indexOf(id);
  return { prev: i > 0 ? ids[i - 1] : null, next: i >= 0 && i < ids.length - 1 ? ids[i + 1] : null };
}
