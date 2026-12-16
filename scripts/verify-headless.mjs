// Verifies code tasks in headless Chrome, one top-level page per run (starter must fail, solution must pass).
// Usage: node scripts/verify-headless.mjs [lesson-id-prefix]   e.g.  node scripts/verify-headless.mjs react/
// Unlike verify-tasks.html (many iframes, throttled offscreen), each run gets its own page, so layout and timing tests are reliable.
// Needs Chrome; set CHROME to its path if it isn't in the default Windows location.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.env.CONTENT_DIR ??= path.join(root, 'content');
const { loadAllLessons } = await import('../content/index.js');
const { headless } = await import('./lib/headless.mjs');

const prefix = process.argv[2] ?? '';
const { run, cleanup } = headless();

let bad = 0, count = 0;
for (const lesson of loadAllLessons('en').values()) {
  if (!lesson.id.startsWith(prefix)) continue;
  for (const task of lesson.tasks) {
    const starter = { html: task.html, css: task.css, js: task.js, py: task.py, sql: task.sql };
    const s = run(starter, task);
    const f = run({ ...starter, ...task.solution }, task);
    count += 2;
    const ok = s && s.some((r) => !r.pass) && f && f.every((r) => r.pass);
    if (!ok) bad++;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${task.id}`);
    if (!f || !f.every((r) => r.pass)) console.log('   solution:', JSON.stringify(f));
    if (!s || !s.some((r) => !r.pass)) console.log('   starter:', JSON.stringify(s));
  }
}
cleanup();
console.log(`${count} runs, ${bad} failing tasks`);
process.exit(bad ? 1 : 0);
