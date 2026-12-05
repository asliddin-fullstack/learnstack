'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { useProgress } from '@/lib/hooks';
import { IconCheck, IconSearch } from '../Icons';
import { useCatalog } from './CatalogContext';

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯʻʼ'‘’`]/g, '');

/** Ctrl+K / "/" jump-to-lesson dialog over every course and lesson title. */
export function SearchPalette() {
  const { t, href } = useI18n();
  const catalog = useCatalog();
  const router = useRouter();
  const done = new Set(useProgress().data?.lessons ?? []);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  const items = useMemo(() => catalog.flatMap((c) => [
    { id: c.slug, path: `/learn/${c.slug}`, title: c.title, meta: `${t.search.course} ${String(c.n).padStart(2, '0')}`, key: norm(c.title) },
    ...c.lessons.map((l) => ({ id: l.id, path: `/learn/${l.id}`, title: l.title, meta: `${l.n} · ${c.title}`, key: norm(`${l.title} ${l.n}`) })),
  ]), [catalog, t]);

  const results = useMemo(() => {
    const words = norm(query).split(/\s+/).filter(Boolean);
    if (!words.length) return items.filter((i) => !i.id.includes('/')).slice(0, 30);
    return items.filter((i) => words.every((w) => i.key.includes(w))).slice(0, 30);
  }, [items, query]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || ['INPUT', 'TEXTAREA'].includes(e.target.tagName));
      if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) {
        e.preventDefault();
        setOpen(true);
      }
    }
    const onOpen = () => setOpen(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener('rm:search', onOpen);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('rm:search', onOpen); };
  }, []);

  useEffect(() => {
    if (open) { setQuery(''); setActive(0); setTimeout(() => input.current?.focus(), 0); }
  }, [open]);

  function go(path: string) {
    setOpen(false);
    router.push(href(path));
  }

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-[12vh] backdrop-blur-sm" onClick={() => setOpen(false)}>
      <div role="dialog" aria-modal aria-label={t.search.open} className="card w-full max-w-xl overflow-hidden border-line-strong shadow-2xl shadow-black/40" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 border-b border-line px-4">
          <IconSearch width={17} height={17} className="text-muted" />
          <input ref={input} value={query} placeholder={t.search.placeholder} aria-label={t.search.placeholder}
            role="combobox" aria-expanded aria-controls="search-results" aria-activedescendant={results[active] ? `sr-${active}` : undefined}
            className="h-13 flex-1 bg-transparent text-base outline-none placeholder:text-faint focus-visible:outline-none"
            onChange={(e) => { setQuery(e.target.value); setActive(0); }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setOpen(false);
              else if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
              else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
              else if (e.key === 'Enter' && results[active]) go(results[active].path);
            }} />
          <kbd className="hidden rounded border border-line px-1.5 font-mono text-[10px] text-faint sm:block">esc</kbd>
        </div>
        <ul id="search-results" role="listbox" className="max-h-[55vh] overflow-y-auto py-1">
          {results.map((r, i) => (
            <li key={r.id} id={`sr-${i}`} role="option" aria-selected={i === active}>
              <button onClick={() => go(r.path)} onMouseMove={() => setActive(i)}
                className={`flex w-full items-center gap-3 px-4 py-2.5 text-left ${i === active ? 'bg-surface-3' : ''}`}>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-ink">{r.title}</span>
                  <span className="block truncate font-mono text-[11px] text-muted">{r.meta}</span>
                </span>
                {done.has(r.id) && <IconCheck width={14} height={14} className="text-accent" />}
              </button>
            </li>
          ))}
          {!results.length && <li className="px-4 py-6 text-center text-sm text-muted">{t.search.empty}</li>}
        </ul>
      </div>
    </div>
  );
}
