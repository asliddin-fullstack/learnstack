import type { ReactNode } from 'react';

export type TocItem = { id: string; text: string };

/** "Step 1: `display`" → "step-1-display". Keeps letters from every script (Cyrillic, Uzbek ʻ). */
export function slugify(text: string): string {
  return text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '') || 'section';
}

/** Markdown inline marks off: what the reader sees in the rendered heading. */
const plain = (md: string) => md.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[`*_]/g, '').trim();

/** Hands out ids in heading order, numbering repeats ("intro", "intro-2"). */
export function idMaker() {
  const seen = new Map<string, number>();
  return (text: string) => {
    const base = slugify(text);
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    return n === 1 ? base : `${base}-${n}`;
  };
}

/** The lesson's `##` headings, skipping code fences, with the same ids the MDX h2 gets. */
export function lessonHeadings(body: string): TocItem[] {
  const next = idMaker();
  const out: TocItem[] = [];
  let fence = false;
  for (const line of body.split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    const m = !fence && /^##\s+(.+?)\s*#*\s*$/.exec(line);
    if (m) { const text = plain(m[1]); out.push({ id: next(text), text }); }
  }
  return out;
}

/** Text content of rendered children, for the h2 id. */
export function nodeText(node: ReactNode): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join('');
  if (typeof node === 'object' && 'props' in node) return nodeText((node.props as { children?: ReactNode }).children);
  return '';
}
