import { AppShell } from '@/components/AppShell';
import type { Locale } from '@/i18n/config';
import { catalogSummary } from '@/lib/content';

export default async function LearnLayout({ children, params }: LayoutProps<'/[lang]/learn'>) {
  const { lang } = await params;
  return <AppShell catalog={catalogSummary(lang as Locale)}>{children}</AppShell>;
}
