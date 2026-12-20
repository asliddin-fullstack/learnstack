'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useDismiss } from '@/lib/useDismiss';
import { LOCALES, LOCALE_NAMES, localePath, stripLocale, type Locale } from '@/i18n/config';
import { useI18n } from '@/i18n/I18nProvider';
import { IconCheck, IconGear, IconGlobe } from './Icons';

type Theme = 'dark' | 'light' | 'system';
type Size = 's' | 'm' | 'l';

function applyTheme(theme: Theme) {
  const effective = theme === 'system' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : theme;
  document.documentElement.dataset.theme = effective;
}

/** Gear button: theme and text size. Choices live in localStorage (read before paint by the layout script). */
export function SettingsMenu({ withTour = true }: { withTour?: boolean }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>('dark');
  const [size, setSize] = useState<Size>('m');

  useEffect(() => {
    setTheme((localStorage.getItem('rm:theme') as Theme) ?? 'dark');
    setSize((localStorage.getItem('rm:size') as Size) ?? 'm');
  }, []);

  const box = useRef<HTMLDivElement>(null);
  useDismiss(box, open, () => setOpen(false));

  function chooseTheme(v: Theme) {
    localStorage.setItem('rm:theme', v);
    setTheme(v);
    applyTheme(v);
  }
  function chooseSize(v: Size) {
    localStorage.setItem('rm:size', v);
    setSize(v);
    document.documentElement.dataset.size = v;
  }
  const seg = (active: boolean) =>
    `min-h-9 flex-1 rounded-md px-2 text-xs transition-colors ${active ? 'bg-surface-3 text-ink shadow-[inset_0_0_0_1px_var(--color-line-strong)]' : 'text-muted hover:text-ink'}`;

  return (
    <div ref={box} className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="dialog" title={t.settings.title} aria-label={t.settings.title}
        className="grid size-10 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink">
        <IconGear width={18} height={18} />
      </button>
      {open && (
        <>
          <div role="dialog" aria-label={t.settings.title}
            className={`card absolute top-11 z-50 w-72 space-y-4 border-line-strong p-4 shadow-2xl shadow-black/30 right-0`}>
            <fieldset>
              <legend className="label mb-2">{t.settings.theme}</legend>
              <div className="flex gap-1 rounded-lg bg-surface-2 p-1">
                {(['dark', 'light', 'system'] as Theme[]).map((v) => (
                  <button key={v} className={seg(theme === v)} aria-pressed={theme === v} onClick={() => chooseTheme(v)}>{t.settings[v]}</button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="label mb-2">{t.settings.textSize}</legend>
              <div className="flex gap-1 rounded-lg bg-surface-2 p-1">
                {([['s', t.settings.small, 'text-[11px]'], ['m', t.settings.medium, 'text-xs'], ['l', t.settings.large, 'text-sm']] as const).map(([v, label, cls]) => (
                  <button key={v} className={`${seg(size === v)} ${cls}`} aria-pressed={size === v} onClick={() => chooseSize(v)}>{label}</button>
                ))}
              </div>
            </fieldset>
            {withTour && <button className="text-xs text-muted underline underline-offset-2 hover:text-ink"
              onClick={() => { setOpen(false); window.dispatchEvent(new Event('rm:tour')); }}>
              {t.settings.tour}
            </button>}
          </div>
        </>
      )}
    </div>
  );
}

/** Header language switcher: the current language's code, and a menu of all three in their own names. */
export function LanguageMenu() {
  const { t, locale } = useI18n();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useDismiss(box, open, () => setOpen(false));

  function chooseLocale(l: Locale) {
    setOpen(false);
    if (l === locale) return;
    // Full load: the root layout (html lang, fonts, dictionaries) belongs to the locale.
    window.location.assign(localePath(l, stripLocale(pathname)) + window.location.search);
  }

  return (
    <div ref={box} className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" title={t.settings.language}
        aria-label={`${t.settings.language}: ${LOCALE_NAMES[locale]}`}
        className="flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-lg px-2 font-mono text-xs text-muted uppercase hover:bg-surface-2 hover:text-ink">
        <IconGlobe width={17} height={17} className="max-[420px]:hidden" />{locale}
      </button>
      {open && (
        <div role="menu" aria-label={t.settings.language}
          className="card absolute top-11 right-0 z-50 w-44 border-line-strong p-1 shadow-2xl shadow-black/30">
          {LOCALES.map((l) => (
            <button key={l} role="menuitemradio" aria-checked={l === locale} lang={l} onClick={() => chooseLocale(l)}
              className={`flex min-h-10 w-full items-center justify-between gap-3 rounded-md px-3 text-left text-sm ${l === locale ? 'text-ink' : 'text-ink-2 hover:bg-surface-2 hover:text-ink'}`}>
              <span>{LOCALE_NAMES[l]}</span>
              {l === locale ? <IconCheck width={16} height={16} className="text-accent" /> : <span className="font-mono text-[11px] text-faint uppercase">{l}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
