import type { Metadata } from 'next';
import { Analytics } from '@/components/learn/Analytics';

// Owner-only page: never indexed, and it renders nothing sensitive on the server (data comes from the admin API).
export const metadata: Metadata = { title: 'Analytics', robots: { index: false, follow: false } };

export default function AnalyticsPage() {
  return <Analytics />;
}
