export const LOCALES = ['en', 'ru', 'uz'] as const;
export type Locale = (typeof LOCALES)[number];

export const LOCALE_NAMES: Record<Locale, string> = { en: 'English', ru: 'Русский', uz: 'Oʻzbekcha' };

export const isLocale = (x: unknown): x is Locale => (LOCALES as readonly unknown[]).includes(x);

/** English keeps the original, unprefixed URLs (next.config rewrites them to /en/...). */
export function localePath(locale: Locale, path: string) {
  return locale === 'en' ? path : `/${locale}${path === '/' ? '' : path}`;
}

export function stripLocale(pathname: string) {
  const m = pathname.match(/^\/(en|ru|uz)(?=\/|$)/);
  return m ? pathname.slice(m[0].length) || '/' : pathname;
}
