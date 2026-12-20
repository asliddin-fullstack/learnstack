import type { MetadataRoute } from 'next';
import { LOCALES, type Locale } from '@/i18n/config';
import { catalogSummary } from '@/lib/content';

// Every public course and lesson page in all three languages, so search engines can find them.
// English has no prefix (/learn/...); Russian and Uzbek live under /ru and /uz.
export const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://learnstack-three.vercel.app';

const url = (locale: Locale, path: string) => `${SITE}${locale === 'en' ? '' : `/${locale}`}${path}`;
const languages = (path: string) => Object.fromEntries(LOCALES.map((l) => [l, url(l, path)]));

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ['/', ...catalogSummary('en').flatMap((c) => [`/learn/${c.slug}`, ...c.lessons.map((l) => `/learn/${c.slug}/${l.slug}`)])];
  return paths.flatMap((path) => LOCALES.map((locale) => ({ url: url(locale, path), alternates: { languages: languages(path) } })));
}
