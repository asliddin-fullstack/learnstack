// Re-runs stored code-task passes in headless Chrome on this machine and lists the ones whose code does not actually
// pass. Task passes are reported by the learner's browser; this is the after-the-fact check. Read-only: it only SELECTs.
// The learners' code runs in Chrome here (sandboxed like any web page), never on the API server.
// Usage: DATABASE_URL=postgres://… node scripts/audit-task-passes.mjs [task-id-prefix] [--limit=200]
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.env.CONTENT_DIR ??= path.join(root, 'content');
const { loadAllLessons } = await import('../content/index.js');
const { headless } = await import('./lib/headless.mjs');

const prefix = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? '';
const limit = Number(process.argv.find((a) => a.startsWith('--limit='))?.split('=')[1] ?? 200);
if (!process.env.DATABASE_URL) {
  console.error('Set DATABASE_URL (a read-only role is enough).');
  process.exit(2);
}

const tasks = new Map();
for (const lesson of loadAllLessons('en').values()) for (const t of lesson.tasks) tasks.set(t.id, t);

const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
const { rows } = await db.query(
  'SELECT "userId", "taskId", code, "passedAt" FROM "TaskPass" WHERE "taskId" LIKE $1 ORDER BY "passedAt" DESC LIMIT $2',
  [`${prefix}%`, limit],
);
await db.end();

const { run, cleanup } = headless();
let suspicious = 0;
for (const r of rows) {
  const task = tasks.get(r.taskId);
  if (!task) continue; // task removed from the syllabus since
  const results = run({ html: task.html, css: task.css, js: task.js, py: task.py, sql: task.sql, ...r.code }, task);
  const ok = results && results.length > 0 && results.every((x) => x.pass);
  if (!ok) suspicious++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${r.taskId}  user ${r.userId}  ${new Date(r.passedAt).toISOString().slice(0, 10)}`);
  if (!ok) console.log('     failing:', results ? results.filter((x) => !x.pass).map((x) => x.name).join('; ') : 'no results (Chrome hung)');
}
cleanup();
console.log(`${rows.length} passes re-run, ${suspicious} do not pass now`);
process.exit(suspicious ? 1 : 0);
