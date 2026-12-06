// Verifies code tasks in headless Chrome, one top-level page per run (starter must fail, solution must pass).
// Usage: node scripts/verify-headless.mjs [lesson-id-prefix]   e.g.  node scripts/verify-headless.mjs react/
// Unlike verify-tasks.html (many iframes, throttled offscreen), each run gets its own page, so layout and timing tests are reliable.
// Needs Chrome; set CHROME to its path if it isn't in the default Windows location.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.env.CONTENT_DIR ??= path.join(root, 'content');
const { loadAllLessons } = await import('../content/index.js');
const { buildSrcdoc } = await import('../web/src/lib/srcdoc.ts');

const chrome = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const prefix = process.argv[2] ?? '';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rm-verify-'));
// The harness posts results to the parent; at top level we capture them synchronously into the DOM.
const probe = '<script>window.postMessage=function(m){if(m&&m.type==="results"){var d=document.createElement("pre");d.id="rm-res";d.textContent=JSON.stringify(m.results);document.documentElement.appendChild(d);}};</script>';

function run(files, task) {
  const doc = buildSrcdoc(files, 'r1', task.tests, { tailwind: task.tailwind, react: task.react }).replace('<head>', '<head>' + probe);
  const file = path.join(tmp, 'page.html');
  fs.writeFileSync(file, doc);
  let out;
  try {
    out = execFileSync(chrome, ['--headless=new', '--disable-gpu', '--no-first-run', `--user-data-dir=${path.join(tmp, 'profile')}`,
      '--window-size=1200,900', '--virtual-time-budget=20000', '--dump-dom', 'file:///' + file.replace(/\\/g, '/')], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 90000 });
  } catch {
    return null; // Chrome hung or crashed (e.g. a CDN download stalled): report the run as failed, keep going
  }
  const m = out.match(/<pre id="rm-res">([^<]*)<\/pre>/);
  return m ? JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')) : null;
}

let bad = 0, count = 0;
for (const lesson of loadAllLessons('en').values()) {
  if (!lesson.id.startsWith(prefix)) continue;
  for (const task of lesson.tasks) {
    const starter = { html: task.html, css: task.css, js: task.js };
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
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`${count} runs, ${bad} failing tasks`);
process.exit(bad ? 1 : 0);
