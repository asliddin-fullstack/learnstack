import type { Metadata } from 'next';
import { Dashboard } from '@/components/learn/Dashboard';
import type { Locale } from '@/i18n/config';
import { DICTS } from '@/i18n';

export async function generateMetadata({ params }: PageProps<'/[lang]/learn'>): Promise<Metadata> {
  return { title: DICTS[(await params).lang as Locale].nav.dashboard };
}

export default function LearnPage() {
  return <Dashboard />;
}
