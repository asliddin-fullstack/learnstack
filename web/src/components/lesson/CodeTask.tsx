'use client';
import { css as cssLang } from '@codemirror/lang-css';
import { html as htmlLang } from '@codemirror/lang-html';
import { acceptCompletion } from '@codemirror/autocomplete';
import { javascript, javascriptLanguage, scopeCompletionSource } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { sql as sqlLang, SQLite } from '@codemirror/lang-sql';
import { Prec } from '@codemirror/state';
import { abbreviationTracker, EmmetKnownSyntax } from '@emmetio/codemirror6-plugin';
import { keymap } from '@codemirror/view';
import { tags as t } from '@lezer/highlight';
import { createTheme } from '@uiw/codemirror-themes';
import CodeMirror from '@uiw/react-codemirror';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, type Reward } from '@/lib/api';
import { errorText, useI18n } from '@/i18n/I18nProvider';
import Link from 'next/link';
import { useCelebrate, useGuest, useSignInHref } from '@/lib/hooks';
import { buildSrcdoc, parseRunnerMessage, type Files, type LogLine, type TestResult } from '@/lib/srcdoc';
import { IconCheck, IconPlay, IconReset, IconX } from '../Icons';

export interface TaskData {
  id: string;
  title: string;
  prompt: string;
  html?: string;
  css?: string;
  js?: string;
  py?: string;
  sql?: string;
  focus?: 'html' | 'css' | 'js' | 'py' | 'sql';
  tailwind?: boolean;
  react?: boolean;
  python?: boolean;
  sqlite?: boolean;
  /** SQL tasks: hidden script that creates and fills the tables before query.sql runs */
  db?: string;
  solution?: Files;
  tests: { name: string; code: string }[];
}

type Tab = 'html' | 'css' | 'js' | 'py' | 'sql';
const TAB_FILE: Record<Tab, string> = { html: 'index.html', css: 'style.css', js: 'script.js', py: 'main.py', sql: 'query.sql' };
// Tab: expand an Emmet abbreviation, else accept the highlighted suggestion, else indent (the wrapper's default).
// Highest precedence, because @uiw/react-codemirror puts its indent-with-Tab keymap first.
const tabKeys = Prec.highest(keymap.of([{ key: 'Tab', run: acceptCompletion }]));
// Emmet in HTML and CSS: type an abbreviation (ul>li*3, .card>h2+p, m10) and press Tab to expand it.
// JS also completes from the real browser globals: document., console., Math., localStorage., JSON. ...
const LANGS = {
  html: [htmlLang(), Prec.highest(abbreviationTracker()), tabKeys],
  css: [cssLang(), Prec.highest(abbreviationTracker({ syntax: EmmetKnownSyntax.css })), tabKeys],
  js: [javascript(), javascriptLanguage.data.of({ autocomplete: scopeCompletionSource(globalThis) }), tabKeys],
  py: [python(), tabKeys],
  sql: [sqlLang({ dialect: SQLite, upperCaseKeywords: true }), tabKeys],
};
// React tasks: JSX syntax in the JS tab.
const JSX = [javascript({ jsx: true }), javascriptLanguage.data.of({ autocomplete: scopeCompletionSource(globalThis) }), tabKeys];

// Colours are CSS variables (globals.css), so the editor follows the light/dark theme.
const theme = createTheme({
  theme: 'dark',
  settings: {
    background: 'var(--color-bg)', foreground: 'var(--syn-ident)', caret: 'var(--color-accent)', selection: 'var(--syn-selection)', selectionMatch: 'var(--syn-selection)',
    lineHighlight: 'var(--syn-line)', gutterBackground: 'var(--color-bg)', gutterForeground: 'var(--color-faint)', gutterBorder: 'transparent',
    fontFamily: 'var(--font-jetbrains), ui-monospace, monospace',
  },
  styles: [
    { tag: [t.comment], color: 'var(--syn-comment)' },
    { tag: [t.keyword, t.modifier], color: 'var(--syn-keyword)' },
    { tag: [t.string, t.special(t.string), t.attributeValue], color: 'var(--syn-string)' },
    { tag: [t.number, t.bool, t.null, t.unit], color: 'var(--syn-number)' },
    { tag: [t.propertyName, t.attributeName], color: 'var(--syn-property)' },
    { tag: [t.tagName, t.className, t.typeName], color: 'var(--syn-tag)' },
    { tag: [t.function(t.variableName), t.function(t.propertyName)], color: 'var(--syn-fn)' },
    { tag: [t.operator, t.punctuation, t.bracket, t.angleBracket], color: 'var(--syn-sign)' },
  ],
});

const draftKey = (id: string) => `rm:task:${id}`;
const newRunId = () => Math.random().toString(36).slice(2);

export function CodeTask({ task, passed }: { task: TaskData; passed: boolean }) {
  const starter = useMemo<Files>(() => ({ html: task.html, css: task.css, js: task.js, py: task.py, sql: task.sql }), [task]);
  const tabs = (['html', 'css', 'js', 'py', 'sql'] as Tab[]).filter((k) => typeof starter[k] === 'string');
  const [files, setFiles] = useState<Files>(starter);
  const [tab, setTab] = useState<Tab>(task.focus ?? tabs[tabs.length - 1] ?? 'html');
  const [srcdoc, setSrcdoc] = useState('');
  const [results, setResults] = useState<TestResult[] | null>(null);
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const guest = useGuest();
  const signInHref = useSignInHref();
  const [guestPass, setGuestPass] = useState(false);
  const runId = useRef(newRunId());
  const frame = useRef<HTMLIFrameElement>(null);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const celebrate = useCelebrate();
  const { t } = useI18n();

  // Restore an unfinished draft for this task.
  useEffect(() => {
    const saved = localStorage.getItem(draftKey(task.id));
    if (saved) {
      try { setFiles({ ...starter, ...JSON.parse(saved) }); } catch { /* ignore corrupt draft */ }
    }
  }, [task.id, starter]);

  // Live preview (no tests), debounced while typing. Python only runs on "Run": starting it takes a few seconds.
  useEffect(() => {
    const id = setTimeout(() => {
      localStorage.setItem(draftKey(task.id), JSON.stringify(files));
      if (task.python) return;
      runId.current = newRunId();
      setLogs([]);
      setSrcdoc(buildSrcdoc(files, runId.current, undefined, { tailwind: task.tailwind, react: task.react, sqlite: task.sqlite, setup: task.db }));
    }, 350);
    return () => clearTimeout(id);
  }, [files, task.id]);

  const onResults = useCallback(async (res: TestResult[]) => {
    if (timeout.current) clearTimeout(timeout.current);
    setResults(res);
    setRunning(false);
    setGuestPass(false);
    if (res.length > 0 && res.every((r) => r.pass)) {
      if (guest) return setGuestPass(true); // visitors run tasks freely; saving the pass needs an account
      try {
        celebrate(await api<Reward>('/tasks/attempt', { body: { taskId: task.id, passed: true, code: files } }));
      } catch (e) {
        setError(errorText(t, e));
      }
    }
  }, [celebrate, files, task.id, t, guest]);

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
    if (running) return;
    setError(null);
    setResults(null);
    setLogs([]);
    setRunning(true);
    runId.current = newRunId();
    setSrcdoc(buildSrcdoc(files, runId.current, task.tests, { tailwind: task.tailwind, react: task.react, python: task.python, sqlite: task.sqlite, setup: task.db }));
    timeout.current = setTimeout(() => {
      setRunning(false);
      setError(t.task.timeout);
    }, task.python ? 45_000 : task.sqlite ? 15_000 : 4000); // the first Python run downloads the runtime (~10 MB, cached after)
  }

  // Ctrl/Cmd+Enter in the editor runs the checks; the ref keeps the keymap pointed at the latest files.
  const runRef = useRef(runChecks);
  runRef.current = runChecks;
  const runKey = useMemo(() => Prec.highest(keymap.of([{ key: 'Mod-Enter', run: () => { runRef.current(); return true; } }])), []);
  const extensions = useMemo(() => [...(tab === 'js' && task.react ? JSX : LANGS[tab]), runKey], [tab, runKey, task.react]);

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
    <section className="flex h-full flex-col overflow-y-auto md:overflow-hidden" aria-label={t.task.label(task.title)}>
      <div className="max-h-[30vh] shrink-0 overflow-y-auto border-b border-line px-4 py-3 md:px-5">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="font-semibold">{task.title}</h3>
          {done && <span className="flex shrink-0 items-center gap-1 font-mono text-xs text-accent"><IconCheck width={14} height={14} />{t.task.passed}</span>}
        </div>
        <p className="mt-1 max-w-4xl text-sm text-ink-2">{task.prompt}</p>
      </div>

      <div className="flex shrink-0 items-center border-b border-line bg-surface font-mono text-xs" role="tablist">
        {tabs.map((k) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`min-h-11 border-r border-line px-3 transition-colors sm:px-4 ${tab === k ? 'bg-bg text-ink shadow-[inset_0_2px_0_var(--color-accent)]' : 'text-muted hover:text-ink'}`}>
            {k === 'js' && task.react ? 'App.jsx' : TAB_FILE[k]}
          </button>
        ))}
        <div className="ml-auto flex items-center gap-1 px-2">
          <button onClick={reset} className="grid size-9 place-items-center rounded-md text-muted hover:bg-surface-3 hover:text-ink" title={t.task.reset} aria-label={t.task.reset}>
            <IconReset width={15} height={15} />
          </button>
          <button onClick={runChecks} disabled={running} title={`${t.task.run} (Ctrl+Enter)`} className="btn-primary min-h-9 px-3 py-1.5 text-xs">
            <IconPlay width={13} height={13} />{running ? t.task.running : t.task.run}
          </button>
        </div>
      </div>

      <div className="grid shrink-0 md:min-h-0 md:flex-1 md:shrink md:grid-cols-2">
      <div className="h-[45vh] min-h-0 overflow-hidden md:h-auto">
      <CodeMirror
        value={files[tab] ?? ''}
        onChange={(v) => setFiles((f) => ({ ...f, [tab]: v }))}
        extensions={extensions}
        theme={theme}
        height="100%"
        basicSetup={{ foldGutter: false, highlightActiveLineGutter: false, autocompletion: true }}
        aria-label={t.task.editor(tab === 'js' && task.react ? 'App.jsx' : TAB_FILE[tab])}
        className="h-full text-[13px]"
      />
      </div>

      <div className="flex h-[35vh] flex-col border-t border-line md:h-auto md:border-t-0 md:border-l">
        <div className="label shrink-0 border-b border-line bg-surface px-4 py-2">{task.python || task.sqlite ? t.task.output : t.task.preview}</div>
        <iframe ref={frame} title={t.task.preview} sandbox="allow-scripts allow-modals allow-forms" srcDoc={srcdoc} className="block min-h-0 w-full flex-1 bg-white" />
      </div>
      </div>

      <div className="label shrink-0 border-t border-line bg-surface px-4 py-2">{t.task.console}</div>
      <div className="h-44 shrink-0 overflow-y-auto bg-surface-2 px-4 py-3 font-mono text-[12.5px] leading-relaxed" aria-live="polite">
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
            {t.task.summary(results.filter((r) => r.pass).length, results.filter((r) => !r.pass).length)}
            {allPass && <span className="text-accent"> · {t.task.nice}</span>}
            {!allPass && task.solution && (
              <button onClick={showSolution} className="ml-3 text-ink-2 underline underline-offset-2 hover:text-ink">{t.task.stuck}</button>
            )}
          </div>
        )}
        {!results && !logs.length && !running && <div className="text-faint">{t.task.ready}</div>}
        {error && <div role="alert" className="text-danger">{error}</div>}
        {guestPass && <Link href={signInHref} className="text-accent underline underline-offset-4 hover:no-underline">{t.guest.task}</Link>}
      </div>
    </section>
  );
}
