import { MDXRemote } from 'next-mdx-remote/rsc';
import type { ReactElement, ReactNode } from 'react';
import remarkGfm from 'remark-gfm';
import { highlight, type LanguageName } from 'sugar-high';
import type { Dict } from '@/i18n';
import { Preview } from './Preview';
import { idMaker, nodeText } from '@/lib/toc';

const LANG_ALIASES: Record<string, LanguageName> = {
  js: 'javascript', jsx: 'javascript', javascript: 'javascript', ts: 'typescript', tsx: 'typescript', typescript: 'typescript',
  html: 'html', css: 'css', json: 'json', sql: 'sql', sh: 'shell', bash: 'shell', shell: 'shell', yaml: 'yaml', md: 'markdown',
};

function Pre({ children }: { children?: ReactNode }) {
  const code = children as ReactElement<{ className?: string; children?: string }>;
  const lang = code?.props?.className?.replace('language-', '') ?? '';
  const source = String(code?.props?.children ?? '').replace(/\n$/, '');
  const name = LANG_ALIASES[lang];
  return (
    <figure className="not-prose">
      <pre className="codeblock">
        <code dangerouslySetInnerHTML={{ __html: name ? highlight(source, { lang: name }) : escapeHtml(source) }} />
      </pre>
    </figure>
  );
}

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

type Labels = Dict['lesson'];

/** "In real life" box: the everyday comparison that makes the idea click. */
const makeAnalogy = (l: Labels) => function Analogy({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <aside className="rounded-xl border border-amber/25 bg-amber/[0.05] px-5 py-4">
      <div className="font-mono text-[11px] tracking-[0.12em] text-amber uppercase">{l.analogy}{title ? ` — ${title}` : ''}</div>
      <div className="mt-2 space-y-3 text-ink-2 [&_strong]:text-ink">{children}</div>
    </aside>
  );
}

const makeNote = (l: Labels) => function Note({ children }: { children: ReactNode }) {
  return (
    <aside className="rounded-xl border border-info/25 bg-info/[0.05] px-5 py-4">
      <div className="label text-info">{l.note}</div>
      <div className="mt-1.5 space-y-3">{children}</div>
    </aside>
  );
}

const makeWarning = (l: Labels) => function Warning({ children }: { children: ReactNode }) {
  return (
    <aside className="rounded-xl border border-danger/30 bg-danger/[0.05] px-5 py-4">
      <div className="label text-danger">{l.warning}</div>
      <div className="mt-1.5 space-y-3">{children}</div>
    </aside>
  );
}

const makeDraft = (l: Labels) => function Draft() {
  return (
    <aside className="rounded-xl border border-dashed border-line-strong px-5 py-4 text-sm text-muted">
      <span className="label">{l.outline}</span>
      <p className="mt-1.5">{l.outlineText}</p>
    </aside>
  );
}

/** Nested boxes, outermost first — e.g. the CSS box model. */
function Layers({ items }: { items: string[] }) {
  const tones = ['border-amber/40 text-amber', 'border-danger/40 text-danger', 'border-info/40 text-info', 'border-accent/60 text-accent'];
  const render = (i: number): ReactNode =>
    i === items.length - 1 ? (
      <div className="rounded-md bg-accent/15 px-8 py-4 text-center font-mono text-xs text-accent">{items[i]}</div>
    ) : (
      <div className={`rounded-lg border border-dashed p-3 pt-1.5 font-mono text-[11px] ${tones[i % tones.length]}`}>
        <div className="mb-1.5">{items[i]}</div>
        {render(i + 1)}
      </div>
    );
  return <div className="not-prose mx-auto w-fit">{render(0)}</div>;
}

function components(l: Labels) {
  const nextId = idMaker(); // a fresh counter per lesson, matching lessonHeadings()
  return {
    pre: Pre, Layers,
    h2: ({ children }: { children?: ReactNode }) => <h2 id={nextId(nodeText(children))} className="rm-anchor">{children}</h2>,
    Analogy: makeAnalogy(l), Note: makeNote(l), Warning: makeWarning(l), Draft: makeDraft(l),
    Preview: (p: Parameters<typeof Preview>[0]) => <Preview title={l.result} {...p} />,
  };
}

export function Mdx({ source, labels }: { source: string; labels: Labels }) {
  return (
    <div className="prose-lesson">
      <MDXRemote source={source} components={components(labels)} options={{ blockJS: false, mdxOptions: { remarkPlugins: [remarkGfm] } }} />
    </div>
  );
}
