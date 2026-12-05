import type { Metadata } from 'next';
import { Review } from '@/components/learn/Review';
import type { Locale } from '@/i18n/config';
import { DICTS } from '@/i18n';

export async function generateMetadata({ params }: PageProps<'/[lang]/learn/review'>): Promise<Metadata> {
  return { title: DICTS[(await params).lang as Locale].nav.review };
}

export default function ReviewPage() {
  return <Review />;
}
