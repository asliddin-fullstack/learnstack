'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LOCALES, LOCALE_NAMES, localePath, stripLocale, type Locale } from '@/i18n/config';
import { useI18n } from '@/i18n/I18nProvider';
import { IconGear } from './Icons';

type Theme = 'dark' | 'light' | 'system';
type Size = 's' | 'm' | 'l';

function applyTheme(theme: Theme) {
  const effective = theme === 'system' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : theme;
  document.documentElement.dataset.theme = effective;
}

/** Gear button: theme, language and text size. Choices live in localStorage (read before paint by the layout script). */
export function SettingsMenu({ withTour = true }: { withTour?: boolean }) {
  const { t, locale } = useI18n();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>('dark');
  const [size, setSize] = useState<Size>('m');

  useEffect(() => {
    setTheme((localStorage.getItem('rm:theme') as Theme) ?? 'dark');
    setSize((localStorage.getItem('rm:size') as Size) ?? 'm');
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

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
  function chooseLocale(l: Locale) {
    // Full load: the root layout (html lang, fonts, dictionaries) belongs to the locale.
    window.location.assign(localePath(l, stripLocale(pathname)) + window.location.search);
  }

  const seg = (active: boolean) =>
    `min-h-9 flex-1 rounded-md px-2 text-xs transition-colors ${active ? 'bg-surface-3 text-ink shadow-[inset_0_0_0_1px_var(--color-line-strong)]' : 'text-muted hover:text-ink'}`;

  return (
    <div className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="dialog" title={t.settings.title} aria-label={t.settings.title}
        className="grid size-9 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink">
        <IconGear width={18} height={18} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden />
          <div role="dialog" aria-label={t.settings.title}
            className={`card absolute top-11 z-50 w-72 space-y-4 border-line-strong p-4 shadow-2xl shadow-black/30 right-0`}>
            <fieldset>
              <legend className="label mb-2">{t.settings.language}</legend>
              <div className="flex gap-1 rounded-lg bg-surface-2 p-1">
                {LOCALES.map((l) => (
                  <button key={l} className={seg(l === locale)} aria-pressed={l === locale} onClick={() => l !== locale && chooseLocale(l)} lang={l}>{LOCALE_NAMES[l]}</button>
                ))}
              </div>
            </fieldset>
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
