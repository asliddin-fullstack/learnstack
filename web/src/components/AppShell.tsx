'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { stripLocale } from '@/i18n/config';
import { useI18n } from '@/i18n/I18nProvider';
import { api, ApiError } from '@/lib/api';
import type { CatalogSummary } from '@/lib/content';
import { useMe, useStats } from '@/lib/hooks';
import { IconBolt, IconCards, IconFlame, IconHome, IconLogout, IconSearch, IconUser } from './Icons';
import { CatalogProvider } from './learn/CatalogContext';
import { SearchPalette } from './learn/SearchPalette';
import { Tour } from './learn/Tour';
import { Logo } from './Logo';
import { SettingsMenu } from './Settings';

const NAV = [
  { path: '/learn', key: 'dashboard', icon: IconHome },
  { path: '/learn/review', key: 'review', icon: IconCards },
  { path: '/learn/profile', key: 'profile', icon: IconUser },
] as const;

function isActive(path: string, target: string) {
  if (target === '/learn') return path === '/learn' || !NAV.slice(1).some((n) => path.startsWith(n.path));
  return path.startsWith(target);
}

export function AppShell({ catalog, children }: { catalog: CatalogSummary; children: ReactNode }) {
  const { t, href } = useI18n();
  const pathname = usePathname();
  const path = stripLocale(pathname);
  const router = useRouter();
  const qc = useQueryClient();
  const me = useMe();
  const stats = useStats();

  useEffect(() => {
    if (me.error instanceof ApiError && me.error.status === 401) router.replace(`${href('/login')}?next=${encodeURIComponent(pathname)}`);
  }, [me.error, pathname, router, href]);

  async function logout() {
    await api('/auth/logout', { method: 'POST', body: {} }).catch(() => {});
    qc.clear();
    router.replace(href('/'));
  }

  // Breadcrumb in titles, not slugs: ~/HTML/Forms and inputs
  const parts = path.split('/').filter(Boolean).slice(1);
  const course = catalog.find((c) => c.slug === parts[0]);
  const crumbs = [
    { label: t.nav.dashboard, path: '/learn' },
    ...(parts[0] === 'review' ? [{ label: t.nav.review, path: '/learn/review' }] : []),
    ...(parts[0] === 'profile' ? [{ label: t.nav.profile, path: '/learn/profile' }] : []),
    ...(course ? [{ label: course.title, path: `/learn/${course.slug}` }] : []),
    ...(course && parts[1] ? [{ label: course.lessons.find((l) => l.slug === parts[1])?.title ?? parts[1], path }] : []),
  ];

  return (
    <CatalogProvider catalog={catalog}>
      <div className="flex min-h-dvh">
        <aside className="sticky top-0 hidden h-dvh w-16 shrink-0 flex-col items-center gap-2 border-r border-line bg-surface py-4 md:flex">
          <Logo compact href={href('/learn')} />
          <nav className="mt-6 flex flex-col gap-1" aria-label={t.nav.main}>
            {NAV.map(({ path: p, key, icon: Icon }) => (
              <Link key={p} href={href(p)} title={t.nav[key]} aria-label={t.nav[key]} aria-current={isActive(path, p) ? 'page' : undefined}
                className={`grid size-10 place-items-center rounded-lg transition-colors ${isActive(path, p) ? 'bg-surface-3 text-accent' : 'text-muted hover:bg-surface-2 hover:text-ink'}`}>
                <Icon />
              </Link>
            ))}
          </nav>
          <button onClick={logout} title={t.nav.signOut} aria-label={t.nav.signOut} className="mt-auto grid size-10 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink">
            <IconLogout />
          </button>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-line bg-bg/85 px-4 backdrop-blur md:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <span className="md:hidden"><Logo compact href={href('/learn')} /></span>
              <nav aria-label="Breadcrumb" className="hidden min-w-0 truncate font-mono text-xs text-muted sm:block">
                ~/{crumbs.map((c, i, all) => (
                  <span key={c.path}>
                    {i > 0 && '/'}
                    {i === all.length - 1 ? <span className="text-ink">{c.label}</span> : <Link href={href(c.path)} className="hover:text-ink">{c.label}</Link>}
                  </span>
                ))}
              </nav>
            </div>
            <div className="flex items-center gap-1.5">
              {stats.data && (
                <>
                  <span className="pill" title={t.header.xpTitle}><IconBolt width={13} height={13} className="text-accent" />{stats.data.xp.toLocaleString()} xp</span>
                  <span className="pill" title={stats.data.activeToday ? t.header.streakKept : t.header.streakTodo}>
                    <IconFlame width={13} height={13} className={stats.data.activeToday ? 'text-amber' : 'text-faint'} />{t.header.days(stats.data.streak)}
                  </span>
                  <Link href={href('/learn/review')} className="pill hidden hover:border-line-strong lg:inline-flex" title={t.header.dueTitle}>
                    <IconCards width={13} height={13} className="text-info" />{t.header.due(stats.data.dueCards)}
                  </Link>
                </>
              )}
              <button onClick={() => window.dispatchEvent(new Event('rm:search'))} title={`${t.nav.search} (Ctrl+K)`} aria-label={t.nav.search}
                className="ml-1 flex h-9 items-center gap-2 rounded-lg px-2 text-muted hover:bg-surface-2 hover:text-ink md:border md:border-line md:px-3">
                <IconSearch width={16} height={16} />
                <span className="hidden text-xs xl:inline">{t.nav.search}</span>
                <kbd className="hidden font-mono text-[10px] text-faint xl:inline">Ctrl K</kbd>
              </button>
              <SettingsMenu />
              {me.data?.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={me.data.avatarUrl} alt="" referrerPolicy="no-referrer" className="ml-1 hidden size-8 rounded-full border border-line-strong sm:block" />
              ) : me.data ? (
                <span className="ml-1 hidden size-8 place-items-center rounded-full border border-line-strong bg-surface-2 text-xs font-semibold sm:grid">{me.data.name[0]}</span>
              ) : null}
            </div>
          </header>

          <main className="flex-1 pb-24 md:pb-0">{children}</main>
        </div>

        <nav aria-label={t.nav.main} className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
          {NAV.map(({ path: p, key, icon: Icon }) => (
            <Link key={p} href={href(p)} aria-current={isActive(path, p) ? 'page' : undefined}
              className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] ${isActive(path, p) ? 'text-accent' : 'text-muted'}`}>
              <Icon />{t.nav[key]}
            </Link>
          ))}
          <button onClick={logout} className="flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] text-muted">
            <IconLogout />{t.nav.signOut}
          </button>
        </nav>

        <SearchPalette />
        <Tour />
      </div>
    </CatalogProvider>
  );
}
