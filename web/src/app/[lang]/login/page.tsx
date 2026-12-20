import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Logo } from '@/components/Logo';
import { LanguageMenu, SettingsMenu } from '@/components/Settings';
import { localePath, type Locale } from '@/i18n/config';
import { DICTS } from '@/i18n';
import { LoginButtons } from './LoginButtons';

export async function generateMetadata({ params }: PageProps<'/[lang]/login'>): Promise<Metadata> {
  return { title: DICTS[(await params).lang as Locale].nav.signIn };
}

export default async function LoginPage({ params }: PageProps<'/[lang]/login'>) {
  const locale = (await params).lang as Locale;
  const t = DICTS[locale];
  return (
    <div className="grid min-h-dvh place-items-center px-6 py-10">
      <div className="w-full max-w-sm">
        <div className="flex items-center justify-between">
          <Logo href={localePath(locale, '/')} />
          <div className="flex items-center gap-1"><LanguageMenu /><SettingsMenu withTour={false} /></div>
        </div>
        <h1 className="mt-10 text-2xl font-semibold tracking-tight">{t.login.title}</h1>
        <p className="mt-2 text-sm text-muted">{t.login.lead}</p>
        <div className="card mt-8 p-6">
          <Suspense>
            <LoginButtons />
          </Suspense>
        </div>
        <p className="mt-6 text-xs text-faint">
          {t.login.footBefore}
          <Link href={localePath(locale, '/privacy')} className="underline underline-offset-2 hover:text-ink">{t.login.privacy}</Link>
          {t.login.and}
          <Link href={localePath(locale, '/terms')} className="underline underline-offset-2 hover:text-ink">{t.login.terms}</Link>
          {t.login.footAfter}
        </p>
      </div>
    </div>
  );
}
