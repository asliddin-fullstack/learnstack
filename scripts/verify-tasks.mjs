// Builds scripts/out/verify-tasks.html: runs every task's tests against its starter code (must fail)
// and its solution (must pass) in real sandboxed iframes, exactly like the app does.
// Usage: node scripts/verify-tasks.mjs, then open the HTML file in a browser; results appear on the page.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.env.CONTENT_DIR ??= path.join(root, 'content');
const { loadAllLessons } = await import('../content/index.js');
const { buildSrcdoc } = await import('../web/src/lib/srcdoc.ts');

const runs = [];
for (const lesson of loadAllLessons().values()) {
  for (const task of lesson.tasks) {
    const starter = { html: task.html, css: task.css, js: task.js };
    runs.push({ id: `${task.id} [starter]`, expect: 'fail', doc: buildSrcdoc(starter, `r${runs.length}`, task.tests, { tailwind: task.tailwind, react: task.react }) });
    runs.push({ id: `${task.id} [solution]`, expect: 'pass', doc: buildSrcdoc({ ...starter, ...task.solution }, `r${runs.length}`, task.tests, { tailwind: task.tailwind, react: task.react }) });
  }
}

const page = `<!doctype html><meta charset="utf-8"><title>verifying…</title>
<style>body{font:13px monospace}iframe{width:600px;height:300px;border:1px solid #ccc}.ok{color:green}.bad{color:#c00}</style>
<pre id="out"></pre><div id="frames"></div>
<script>
const runs = ${JSON.stringify(runs).replaceAll("<", String.fromCharCode(92) + "u003c")};
const results = {};
window.addEventListener('message', (e) => {
  const m = e.data;
  if (!m || m.source !== 'rm-runner' || m.type !== 'results') return;
  const i = Number(m.runId.slice(1));
  const run = runs[i];
  const allPass = m.results.length > 0 && m.results.every((r) => r.pass);
  const ok = run.expect === 'pass' ? allPass : !allPass;
  results[run.id] = { ok, expect: run.expect, failing: m.results.filter((r) => !r.pass).map((r) => r.name + (r.error ? ' (' + r.error + ')' : '')) };
  render();
});
function render() {
  const done = Object.keys(results).length;
  const bad = Object.entries(results).filter(([, r]) => !r.ok);
  document.getElementById('out').innerHTML = done + '/' + runs.length + ' runs, ' + bad.length + ' problems<br>' +
    bad.map(([id, r]) => '<span class="bad">✗ ' + id + ' expected ' + r.expect + ': ' + r.failing.join('; ') + '</span>').join('<br>');
  if (done === runs.length) document.title = bad.length ? 'FAIL ' + bad.length : 'PASS';
  window.__verify = { done, total: runs.length, bad };
}
runs.forEach((run) => {
  const f = document.createElement('iframe');
  f.setAttribute('sandbox', 'allow-scripts allow-forms');
  f.srcdoc = run.doc;
  document.getElementById('frames').append(f);
});
render();
</script>`;

const outDir = path.join(root, 'scripts', 'out');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'verify-tasks.html'), page);
console.log(`${runs.length} runs written to scripts/out/verify-tasks.html`);
