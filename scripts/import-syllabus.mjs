// Builds content/courses.json and stub lesson files from the syllabus markdown.
// Usage: node scripts/import-syllabus.mjs [path/to/syllabus.md]
// Existing lesson files are never overwritten, so hand-written lessons are safe.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const syllabusPath = process.argv[2] || path.resolve(root, '..', 'Full-Stack Syllabus.md');
const contentRoot = path.join(root, 'content');

const COURSE_SLUGS = {
  1: 'foundation', 2: 'html', 3: 'css', 4: 'tailwind', 5: 'figma', 6: 'git', 7: 'javascript',
  8: 'leaflet', 9: 'react', 10: 'nextjs', 11: 'firebase', 12: 'nodejs', 13: 'express',
  14: 'mongodb', 15: 'sql', 16: 'auth', 17: 'realtime', 18: 'cli', 19: 'typescript',
  20: 'apis-testing', 21: 'production', 22: 'senior',
};

export function slugify(s) {
  return s.toLowerCase().replace(/&/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

// The source split some bullets on the ';' of HTML entities ("&lt" / "video&gt"). Rejoin and decode.
export function repairBullets(raw) {
  const out = [];
  for (let i = 0; i < raw.length; i++) {
    let cur = raw[i];
    while (/&(lt|gt|amp|#\d+)$/.test(cur) && i + 1 < raw.length) cur += ';' + raw[++i];
    const text = decode(cur)
      .replace(/(<[^<>]+>)(?=[A-Za-z])/g, '$1 ')
      .replace(/(->>?)(?=[A-Za-z])/g, '$1 ')
      .replace(/&&(?=[^\s,&])/g, '&& ')
      .replace(/\|(?=[^\s|,])/g, '| ')
      .trim();
    if (text) out.push(text);
  }
  return out;
}

function decode(s) {
  return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (_, d) => String.fromCharCode(+d)).replace(/&amp;/g, '&');
}

// MDX treats < and { as JSX; escape them in generated prose.
function mdxSafe(s) {
  return s.replace(/[{}]/g, (c) => '\\' + c).replace(/</g, '&lt;');
}

export function parseSyllabus(md) {
  const courses = [];
  let course = null;
  let lesson = null;
  let bullets = [];
  const flush = () => {
    if (lesson) lesson.bullets = repairBullets(bullets);
    bullets = [];
  };
  for (const line of md.split(/\r?\n/)) {
    let m;
    if ((m = line.match(/^## (\d+)\. (.+)$/))) {
      flush(); lesson = null;
      const n = Number(m[1]);
      course = { slug: COURSE_SLUGS[n] ?? slugify(m[2]), n, title: m[2].trim(), source: '', lessons: [] };
      courses.push(course);
    } else if (course && (m = line.match(/^_(.+)_$/))) {
      course.source = m[1].replace(/^Source:\s*/, '');
    } else if (course && (m = line.match(/^### (\d+\.\d+) (.+?)\s*(?:—\s*(.+))?$/))) {
      flush();
      const tag = m[3] ?? '';
      const title = m[2].trim();
      let slug = slugify(title);
      if (course.lessons.some((l) => l.slug === slug)) slug += '-' + m[1].split('.')[1];
      lesson = { slug, n: m[1], title, kind: tag.includes('Practice') ? 'practice' : 'lesson', standard: tag.includes('Standard'), bullets: [], recall: null };
      course.lessons.push(lesson);
    } else if (lesson && (m = line.match(/^- ?(.*)$/))) {
      bullets.push(m[1].trim());
    } else if (lesson && (m = line.match(/^> \*\*Recall:\*\*\s*(.+?)\s*$/))) {
      lesson.recall = { q: m[1].trim(), a: '' };
    } else if (lesson?.recall && (m = line.match(/^> \*\*Answer:\*\*\s*(.+?)\s*$/))) {
      lesson.recall.a = m[1].trim();
    }
  }
  flush();
  return courses;
}

function stubFile(lesson) {
  const body = [
    '<Draft />',
    '',
    "## What you'll learn",
    '',
    ...lesson.bullets.map((b) => `- ${mdxSafe(b)}`),
    '',
  ].join('\n');
  return matter.stringify(body, {
    title: lesson.title,
    summary: lesson.bullets[0] ?? '',
    stub: true,
    minutes: 6,
    xp: 20,
    cards: lesson.recall ? [lesson.recall] : [],
  });
}

function main() {
  const courses = parseSyllabus(fs.readFileSync(syllabusPath, 'utf8'));
  let created = 0;
  for (const c of courses) {
    const dir = path.join(contentRoot, 'courses', c.slug);
    fs.mkdirSync(dir, { recursive: true });
    for (const l of c.lessons) {
      const file = path.join(dir, `${l.slug}.mdx`);
      if (!fs.existsSync(file)) { fs.writeFileSync(file, stubFile(l)); created++; }
    }
  }
  const catalog = courses.map(({ lessons, ...c }) => ({
    ...c,
    lessons: lessons.map(({ bullets, recall, ...l }) => l),
  }));
  fs.writeFileSync(path.join(contentRoot, 'courses.json'), JSON.stringify(catalog, null, 2) + '\n');
  const total = courses.reduce((n, c) => n + c.lessons.length, 0);
  console.log(`${courses.length} courses, ${total} lessons, ${created} new stub files`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
