// Runs a code task's tests against some files in headless Chrome, one top-level page per run.
// Shared by verify-headless.mjs (starter must fail, solution must pass) and audit-task-passes.mjs (re-run stored passes).
// Needs Chrome; set CHROME to its path if it isn't in the default Windows location.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const { buildSrcdoc } = await import('../../web/src/lib/srcdoc.ts');

const chrome = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
// The harness posts results to the parent; at top level we capture them synchronously into the DOM.
const probe = '<script>window.postMessage=function(m){if(m&&m.type==="results"){var d=document.createElement("pre");d.id="rm-res";d.textContent=JSON.stringify(m.results);document.documentElement.appendChild(d);}};</script>';

/** A temp folder for the pages and the Chrome profile, and a runner; call cleanup() when done. */
export function headless() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rm-verify-'));
  /** @returns {{name: string, pass: boolean}[] | null} test results, or null if Chrome hung or crashed */
  function run(files, task) {
    const doc = buildSrcdoc(files, 'r1', task.tests, { tailwind: task.tailwind, react: task.react, python: task.python, sqlite: task.sqlite, setup: task.db }).replace('<head>', '<head>' + probe);
    const file = path.join(tmp, 'page.html');
    fs.writeFileSync(file, doc);
    let out;
    try {
      out = execFileSync(chrome, ['--headless=new', '--disable-gpu', '--no-first-run', `--user-data-dir=${path.join(tmp, 'profile')}`,
        '--window-size=1200,900', '--virtual-time-budget=20000', '--dump-dom', 'file:///' + file.replace(/\\/g, '/')], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 90000 });
    } catch {
      return null; // e.g. a CDN download stalled: report the run as failed, keep going
    }
    const m = out.match(/<pre id="rm-res">([^<]*)<\/pre>/);
    return m ? JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')) : null;
  }
  return { run, cleanup: () => fs.rmSync(tmp, { recursive: true, force: true }) };
}
