'use client';
import { createContext, useContext, type ReactNode } from 'react';
import { ApiError } from '@/lib/api';
import { localePath, type Locale } from './config';
import { DICTS, type Dict } from './index';

const LocaleContext = createContext<Locale>('en');

export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export function useI18n() {
  const locale = useContext(LocaleContext);
  return { locale, t: DICTS[locale], href: (path: string) => localePath(locale, path) };
}

/** API errors are English and technical; learners get a short message in their language. */
export function errorText(t: Dict, e: unknown) {
  if (e instanceof ApiError) {
    if (e.status === 401) return t.errors.signedOut;
    if (e.status === 429) return t.errors.tooMany;
    if (e.status >= 500) return t.errors.server;
    return t.errors.generic;
  }
  return t.errors.server; // fetch itself failed: offline or the API is asleep
}
