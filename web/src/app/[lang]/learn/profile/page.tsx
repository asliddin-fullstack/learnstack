import type { Metadata } from 'next';
import { Profile } from '@/components/learn/Profile';
import type { Locale } from '@/i18n/config';
import { DICTS } from '@/i18n';

export async function generateMetadata({ params }: PageProps<'/[lang]/learn/profile'>): Promise<Metadata> {
  return { title: DICTS[(await params).lang as Locale].nav.profile };
}

export default function ProfilePage() {
  return <Profile />;
}
