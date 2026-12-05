'use client';
import { css as cssLang } from '@codemirror/lang-css';
import { html as htmlLang } from '@codemirror/lang-html';
import { javascript } from '@codemirror/lang-javascript';
import { tags as t } from '@lezer/highlight';
import { createTheme } from '@uiw/codemirror-themes';
import CodeMirror from '@uiw/react-codemirror';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, type Reward } from '@/lib/api';
import { useCelebrate } from '@/lib/hooks';
import { buildSrcdoc, parseRunnerMessage, type Files, type LogLine, type TestResult } from '@/lib/srcdoc';
import { IconCheck, IconPlay, IconReset, IconX } from '../Icons';

export interface TaskData {
  id: string;
  title: string;
  prompt: string;
  html?: string;
  css?: string;
  js?: string;
  focus?: 'html' | 'css' | 'js';
  solution?: Files;
  tests: { name: string; code: string }[];
}

type Tab = 'html' | 'css' | 'js';
const TAB_FILE: Record<Tab, string> = { html: 'index.html', css: 'style.css', js: 'script.js' };
const LANGS = { html: [htmlLang()], css: [cssLang()], js: [javascript()] };

const theme = createTheme({
  theme: 'dark',
  settings: {
    background: '#0e1013', foreground: '#d5d9de', caret: '#8cc2a8', selection: '#8cc2a833', selectionMatch: '#8cc2a81f',
    lineHighlight: '#ffffff06', gutterBackground: '#0e1013', gutterForeground: '#3d434d', gutterBorder: 'transparent',
    fontFamily: 'var(--font-jetbrains), ui-monospace, monospace',
  },
  styles: [
    { tag: [t.comment], color: '#5c6370' },
    { tag: [t.keyword, t.modifier], color: '#c7b3e0' },
    { tag: [t.string, t.special(t.string), t.attributeValue], color: '#d6a866' },
    { tag: [t.number, t.bool, t.null, t.unit], color: '#e0a08a' },
    { tag: [t.propertyName, t.attributeName], color: '#8cc2a8' },
    { tag: [t.tagName, t.className, t.typeName], color: '#93b4d6' },
    { tag: [t.function(t.variableName), t.function(t.propertyName)], color: '#a6c8e8' },
    { tag: [t.operator, t.punctuation, t.bracket, t.angleBracket], color: '#7c838e' },
  ],
});

const draftKey = (id: string) => `rm:task:${id}`;
const newRunId = () => Math.random().toString(36).slice(2);

export function CodeTask({ task, passed }: { task: TaskData; passed: boolean }) {
  const starter = useMemo<Files>(() => ({ html: task.html, css: task.css, js: task.js }), [task]);
  const tabs = (['html', 'css', 'js'] as Tab[]).filter((k) => typeof starter[k] === 'string');
  const [files, setFiles] = useState<Files>(starter);
  const [tab, setTab] = useState<Tab>(task.focus ?? tabs[tabs.length - 1] ?? 'html');
  const [srcdoc, setSrcdoc] = useState('');
  const [results, setResults] = useState<TestResult[] | null>(null);
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const runId = useRef(newRunId());
  const frame = useRef<HTMLIFrameElement>(null);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const celebrate = useCelebrate();

  // Restore an unfinished draft for this task.
  useEffect(() => {
    const saved = localStorage.getItem(draftKey(task.id));
    if (saved) {
      try { setFiles({ ...starter, ...JSON.parse(saved) }); } catch { /* ignore corrupt draft */ }
    }
  }, [task.id, starter]);

  // Live preview (no tests), debounced while typing.
  useEffect(() => {
    const id = setTimeout(() => {
      runId.current = newRunId();
      setLogs([]);
      setSrcdoc(buildSrcdoc(files, runId.current));
      localStorage.setItem(draftKey(task.id), JSON.stringify(files));
    }, 350);
    return () => clearTimeout(id);
  }, [files, task.id]);

  const onResults = useCallback(async (res: TestResult[]) => {
    if (timeout.current) clearTimeout(timeout.current);
    setResults(res);
    setRunning(false);
    if (res.length > 0 && res.every((r) => r.pass)) {
      try {
        celebrate(await api<Reward>('/tasks/attempt', { body: { taskId: task.id, passed: true, code: files } }));
      } catch (e) {
        setError((e as Error).message);
      }
    }
  }, [celebrate, files, task.id]);

  useEffect(() => {
    function onMessage(e: MessageEvent) {
      if (e.source !== frame.current?.contentWindow) return;
      const msg = parseRunnerMessage(e.data, runId.current);
      if (!msg) return;
      if (msg.type === 'log') setLogs((l) => [...l.slice(-49), msg.line]);
      else onResults(msg.results);
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onResults]);

  function runChecks() {
    setError(null);
    setResults(null);
    setLogs([]);
    setRunning(true);
    runId.current = newRunId();
    setSrcdoc(buildSrcdoc(files, runId.current, task.tests));
    timeout.current = setTimeout(() => {
      setRunning(false);
      setError('The checks did not finish in time. Is there an endless loop in your code?');
    }, 4000);
  }

  function reset() {
    localStorage.removeItem(draftKey(task.id));
    setFiles(starter);
    setResults(null);
  }

  function showSolution() {
    if (task.solution) setFiles((f) => ({ ...f, ...task.solution }));
    setResults(null);
  }

  const allPass = results !== null && results.length > 0 && results.every((r) => r.pass);
  const done = passed || allPass;

  return (
    <section className="card overflow-hidden" aria-label={`Task: ${task.title}`}>
      <div className="border-b border-line px-5 py-4">
        <div className="flex items-center justify-between gap-3">
          <div className="label">Your turn</div>
          {done && <span className="flex items-center gap-1 font-mono text-xs text-accent"><IconCheck width={14} height={14} />passed</span>}
        </div>
        <h3 className="mt-1 font-semibold">{task.title}</h3>
        <p className="mt-1 text-sm text-ink-2">{task.prompt}</p>
      </div>

      <div className="flex items-center border-b border-line bg-surface font-mono text-xs" role="tablist">
        {tabs.map((k) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`border-r border-line px-4 py-2.5 transition-colors ${tab === k ? 'bg-bg text-ink shadow-[inset_0_2px_0_var(--color-accent)]' : 'text-muted hover:text-ink'}`}>
            {TAB_FILE[k]}
          </button>
        ))}
        <div className="ml-auto flex items-center gap-1 px-2">
          <button onClick={reset} className="grid size-8 place-items-center rounded-md text-muted hover:bg-surface-3 hover:text-ink" title="Reset to starter code" aria-label="Reset to starter code">
            <IconReset width={15} height={15} />
          </button>
          <button onClick={runChecks} disabled={running} className="btn-primary px-3 py-1.5 text-xs">
            <IconPlay width={13} height={13} />{running ? 'Running…' : 'Run checks'}
          </button>
        </div>
      </div>

      <CodeMirror
        value={files[tab] ?? ''}
        onChange={(v) => setFiles((f) => ({ ...f, [tab]: v }))}
        extensions={LANGS[tab]}
        theme={theme}
        height="240px"
        basicSetup={{ foldGutter: false, highlightActiveLineGutter: false, autocompletion: true }}
        aria-label={`${TAB_FILE[tab]} editor`}
        className="text-[13px]"
      />

      <div className="border-t border-line">
        <div className="label border-b border-line bg-surface px-4 py-2">Preview</div>
        <iframe ref={frame} title="Preview" sandbox="allow-scripts allow-modals" srcDoc={srcdoc} className="block h-48 w-full bg-white" />
      </div>

      <div className="min-h-24 border-t border-line bg-[#0a0c0f] px-4 py-3 font-mono text-[12.5px] leading-relaxed" aria-live="polite">
        {logs.map((l, i) => (
          <div key={i} className={l.level === 'error' ? 'text-danger' : l.level === 'warn' ? 'text-amber' : 'text-ink-2'}>
            <span className="text-faint">› </span>{l.text}
          </div>
        ))}
        {results?.map((r) => (
          <div key={r.name} className={`flex items-start gap-1.5 ${r.pass ? 'text-accent' : 'text-danger'}`}>
            {r.pass ? <IconCheck width={14} height={14} className="mt-[3px] shrink-0" /> : <IconX width={14} height={14} className="mt-[3px] shrink-0" />}
            <span>{r.name}{r.error && <span className="text-muted"> — {r.error}</span>}</span>
          </div>
        ))}
        {results && (
          <div className="mt-1 text-muted">
            {results.filter((r) => r.pass).length} passed, {results.filter((r) => !r.pass).length} failed
            {allPass && <span className="text-accent"> · nice work</span>}
            {!allPass && task.solution && (
              <button onClick={showSolution} className="ml-3 text-ink-2 underline underline-offset-2 hover:text-ink">Stuck? Show solution</button>
            )}
          </div>
        )}
        {!results && !logs.length && !running && <div className="text-faint">Press “Run checks” when you’re ready.</div>}
        {error && <div role="alert" className="text-danger">{error}</div>}
      </div>
    </section>
  );
}
