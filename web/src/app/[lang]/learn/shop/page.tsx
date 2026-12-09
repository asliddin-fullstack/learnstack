import type { Metadata } from 'next';
import { Shop } from '@/components/learn/Shop';
import type { Locale } from '@/i18n/config';
import { DICTS } from '@/i18n';

export async function generateMetadata({ params }: PageProps<'/[lang]/learn/shop'>): Promise<Metadata> {
  return { title: DICTS[(await params).lang as Locale].nav.shop };
}

export default function ShopPage() {
  return <Shop />;
}
