'use client';
import { useEffect, useState } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import type { TocItem } from '@/lib/toc';

/**
 * "On this page" for wide screens: sits in the free space right of the lesson and
 * marks the section being read. Hidden (CSS .rm-toc) where it would not fit.
 */
export function LessonToc({ items }: { items: TocItem[] }) {
  const { t } = useI18n();
  const [active, setActive] = useState<string | undefined>(items[0]?.id);

  useEffect(() => {
    const onScroll = () => {
      let current: string | undefined = items[0]?.id;
      for (const { id } of items) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top < 120) current = id;
      }
      // At the very bottom the last short sections never reach the top: mark the last one.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = items.at(-1)?.id;
      setActive(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [items]);

  if (items.length < 2) return null;
  return (
    <nav aria-label={t.lesson.onThisPage} className="rm-toc absolute top-0 left-full h-full pl-10">
      <div className="sticky top-24 w-52">
        <div className="label">{t.lesson.onThisPage}</div>
        <ul className="mt-3 space-y-0.5 border-l border-line">
          {items.map(({ id, text }) => (
            <li key={id}>
              <a href={`#${id}`} aria-current={active === id ? 'location' : undefined}
                className={`-ml-px block border-l py-1.5 pl-3 text-[13px] leading-snug transition-colors ${active === id ? 'border-accent text-ink' : 'border-transparent text-muted hover:text-ink-2'}`}>
                {text}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
