import type { Metadata } from 'next';
import { LegalPage } from '@/components/LegalPage';
import type { Locale } from '@/i18n/config';
import { DICTS } from '@/i18n';

export async function generateMetadata({ params }: PageProps<'/[lang]/terms'>): Promise<Metadata> {
  return { title: DICTS[(await params).lang as Locale].legal.termsTitle };
}

export default async function TermsPage({ params }: PageProps<'/[lang]/terms'>) {
  const locale = (await params).lang as Locale;
  return <LegalPage locale={locale} title={DICTS[locale].legal.termsTitle} sections={DICTS[locale].legal.terms} />;
}
