// Shared lesson loader used by both the API (answer keys, XP) and the web app (rendering).
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';

export function contentDir() {
  return process.env.CONTENT_DIR || path.resolve(process.cwd(), '..', 'content');
}

let catalogCache = null;
let lessonsCache = null;

/** @returns {import('./index').Course[]} */
export function loadCatalog() {
  if (!catalogCache) {
    catalogCache = JSON.parse(fs.readFileSync(path.join(contentDir(), 'courses.json'), 'utf8'));
  }
  return catalogCache;
}

/** @returns {import('./index').Lesson | null} */
export function loadLesson(courseSlug, lessonSlug) {
  return loadAllLessons().get(`${courseSlug}/${lessonSlug}`) ?? null;
}

/** @returns {Map<string, import('./index').Lesson>} */
export function loadAllLessons() {
  if (lessonsCache) return lessonsCache;
  const map = new Map();
  for (const course of loadCatalog()) {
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
        tasks: (data.tasks ?? []).map((t) => ({ ...t, id: `${id}/${t.id}`, tests: t.tests ?? [] })),
        quiz: data.quiz ?? [],
        cards: (data.cards ?? []).map((c, i) => ({ ...c, id: `${id}#${i}` })),
        takeaways: data.takeaways ?? [],
        body: content,
      });
    });
  }
  lessonsCache = map;
  return map;
}

/** Previous/next lesson ids across the whole route. */
export function neighbours(id) {
  const ids = [...loadAllLessons().keys()];
  const i = ids.indexOf(id);
  return { prev: i > 0 ? ids[i - 1] : null, next: i >= 0 && i < ids.length - 1 ? ids[i + 1] : null };
}
