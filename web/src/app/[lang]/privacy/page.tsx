import type { Metadata } from 'next';
import { LegalPage } from '@/components/LegalPage';
import type { Locale } from '@/i18n/config';
import { DICTS } from '@/i18n';

export async function generateMetadata({ params }: PageProps<'/[lang]/privacy'>): Promise<Metadata> {
  return { title: DICTS[(await params).lang as Locale].legal.privacyTitle };
}

export default async function PrivacyPage({ params }: PageProps<'/[lang]/privacy'>) {
  const locale = (await params).lang as Locale;
  return <LegalPage locale={locale} title={DICTS[locale].legal.privacyTitle} sections={DICTS[locale].legal.privacy} />;
}
