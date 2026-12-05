'use client';
import { useEffect, useState } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { IconFocus } from '../Icons';

const typing = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || Boolean(el.closest('.cm-editor')));

/** Focus mode: hides the app sidebar and header (CSS on html[data-focus]). Toggle with the button or F; Escape leaves. */
export function FocusToggle() {
  const { t } = useI18n();
  const [on, setOn] = useState(false);

  useEffect(() => {
    if (on) document.documentElement.dataset.focus = '';
    else delete document.documentElement.dataset.focus;
  }, [on]);
  // Leaving the lesson page must never keep the rest of the app hidden.
  useEffect(() => () => { delete document.documentElement.dataset.focus; }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return;
      if (e.key === 'f' || e.key === 'F') { e.preventDefault(); setOn((v) => !v); }
      else if (e.key === 'Escape') setOn(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <button onClick={() => setOn((v) => !v)} aria-pressed={on} title={t.lesson.focusHint}
      className={`flex min-h-10 items-center gap-2 rounded-lg border px-3 font-mono text-xs hover:text-ink ${on ? 'border-accent/50 text-accent' : 'border-line text-ink-2 hover:border-line-strong'}`}>
      <IconFocus width={15} height={15} />{t.lesson.focus}
    </button>
  );
}
