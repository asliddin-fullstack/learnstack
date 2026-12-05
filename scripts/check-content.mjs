// Validates every lesson: frontmatter parses, quiz answers are in range, tasks have tests and solutions.
// Usage: node scripts/check-content.mjs
import path from 'node:path';
import { fileURLToPath } from 'node:url';

process.env.CONTENT_DIR ??= path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'content');
const { loadAllLessons } = await import('../content/index.js');

const problems = [];
let written = 0;
for (const l of loadAllLessons().values()) {
  if (!l.stub) written++;
  if (!l.title) problems.push(`${l.id}: missing title`);
  l.quiz.forEach((q, i) => {
    if (!q.q || !Array.isArray(q.options) || q.options.length < 2) problems.push(`${l.id}: quiz ${i} malformed`);
    else if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length) problems.push(`${l.id}: quiz ${i} answer out of range`);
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
console.log(`${loadAllLessons().size} lessons (${written} written, ${loadAllLessons().size - written} outlines)`);
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('content OK');
