import type { Metadata } from 'next';
import { Dashboard } from '@/components/learn/Dashboard';
import { catalogSummary } from '@/lib/content';

export const metadata: Metadata = { title: 'Dashboard' };

export default function LearnPage() {
  return <Dashboard catalog={catalogSummary()} />;
}
