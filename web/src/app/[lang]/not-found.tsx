'use client';
import Link from 'next/link';
import { useI18n } from '@/i18n/I18nProvider';

export default function NotFound() {
  const { t, href } = useI18n();
  return (
    <div className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <div className="font-mono text-sm text-muted">404</div>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">{t.notFound.title}</h1>
        <Link href={href('/learn')} className="btn-ghost mt-6">{t.common.backToDashboard}</Link>
      </div>
    </div>
  );
}
