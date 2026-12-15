// Validates every lesson: frontmatter parses, quiz answers are in range, tasks have tests and solutions.
// Usage: node scripts/check-content.mjs
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { fileURLToPath } from 'node:url';

process.env.CONTENT_DIR ??= path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'content');
const { loadAllLessons, loadCatalog, LOCALES, contentDir } = await import('../content/index.js');

const problems = [];
let written = 0;
for (const l of loadAllLessons().values()) {
  if (!l.stub) written++;
  if (!l.title) problems.push(`${l.id}: missing title`);
  l.quiz.forEach((q, i) => {
    if (!q.q || !Array.isArray(q.options) || q.options.length < 2) problems.push(`${l.id}: quiz ${i} malformed`);
    else if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length) problems.push(`${l.id}: quiz ${i} answer out of range`);
    else {
      // The right answer shouldn't give itself away by being much longer than every wrong one.
      const longestWrong = Math.max(...q.options.filter((_, j) => j !== q.answer).map((o) => String(o).length));
      if (String(q.options[q.answer]).length > 1.6 * longestWrong) problems.push(`${l.id}: quiz ${i} correct answer is much longer than the others`);
    }
  });
  for (const t of l.tasks) {
    if (!t.tests.length) problems.push(`${t.id}: no tests`);
    if (!t.solution) problems.push(`${t.id}: no solution`);
    if (!t.prompt || !t.title) problems.push(`${t.id}: missing title/prompt`);
    for (const test of t.tests) if (!test.name || !test.code) problems.push(`${t.id}: test missing name/code`);
  }
  for (const c of l.cards) if (!c.q || !c.a) problems.push(`${c.id}: card missing q/a`);
  if (!l.stub && l.cards.length === 0) problems.push(`${l.id}: no flashcards`);
}
// Translations: text only, and the same shape as the English lesson (same quiz options, tasks, tests, cards).
const len = (a) => (Array.isArray(a) ? a.length : 0);
const coverage = [];
for (const locale of LOCALES.filter((l) => l !== 'en')) {
  let files = 0;
  for (const l of loadAllLessons().values()) {
    const file = path.join(contentDir(), 'courses', l.course, `${l.slug}.${locale}.mdx`);
    if (!fs.existsSync(file)) continue;
    files++;
    const where = `${l.id} [${locale}]`;
    let data;
    try { data = matter(fs.readFileSync(file, 'utf8')).data; } catch (e) { problems.push(`${where}: frontmatter does not parse: ${e.message}`); continue; }
    if (!data.title) problems.push(`${where}: missing title`);
    if (len(data.quiz) !== l.quiz.length) problems.push(`${where}: ${len(data.quiz)} quiz questions, English has ${l.quiz.length}`);
    (data.quiz ?? []).forEach((q, i) => { if (l.quiz[i] && len(q.options) !== l.quiz[i].options.length) problems.push(`${where}: quiz ${i} has ${len(q.options)} options, English has ${l.quiz[i].options.length}`); });
    if (len(data.tasks) !== l.tasks.length) problems.push(`${where}: ${len(data.tasks)} tasks, English has ${l.tasks.length}`);
    (data.tasks ?? []).forEach((t, i) => { if (l.tasks[i] && len(t.tests) !== l.tasks[i].tests.length) problems.push(`${where}: task ${i} names ${len(t.tests)} tests, English has ${l.tasks[i].tests.length}`); });
    if (len(data.cards) !== l.cards.length) problems.push(`${where}: ${len(data.cards)} cards, English has ${l.cards.length}`);
    for (const k of ['answer', 'solution', 'code', 'html', 'css', 'js']) if (JSON.stringify(data).includes(`"${k}":`)) problems.push(`${where}: contains "${k}" — translations hold text only`);
  }
  const t = fs.existsSync(path.join(contentDir(), 'i18n', `${locale}.json`)) ? JSON.parse(fs.readFileSync(path.join(contentDir(), 'i18n', `${locale}.json`), 'utf8')) : { courses: {}, lessons: {} };
  const missingTitles = [...loadAllLessons(locale).values()].filter((l) => !l.translated && !t.lessons?.[l.id]).length + loadCatalog().filter((c) => !t.courses?.[c.slug]).length;
  coverage.push(`${locale}: ${files} lessons translated, ${missingTitles} titles missing`);
}
console.log(`${loadAllLessons().size} lessons (${written} written, ${loadAllLessons().size - written} outlines)`);
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(coverage.join('\n'));
console.log('content OK');
