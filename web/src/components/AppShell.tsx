'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { stripLocale } from '@/i18n/config';
import { useI18n } from '@/i18n/I18nProvider';
import { api, type User } from '@/lib/api';
import { needsAccount } from '@/lib/access';
import { useDismiss } from '@/lib/useDismiss';
import type { CatalogSummary } from '@/lib/content';
import { useGuest, useMe, useSignInHref, useStats } from '@/lib/hooks';
import { IconBag, IconBolt, IconCards, IconChart, IconCoin, IconFlame, IconHome, IconLogout, IconSearch, IconSidebar, IconUser } from './Icons';
import { CatalogProvider } from './learn/CatalogContext';
import { SearchPalette } from './learn/SearchPalette';
import { Tour } from './learn/Tour';
import { Avatar } from './Avatar';
import { TitleTag } from './shop/TitleTag';
import { Logo } from './Logo';
import { LanguageMenu, SettingsMenu } from './Settings';

const NAV = [
  { path: '/learn', key: 'dashboard', icon: IconHome },
  { path: '/learn/review', key: 'review', icon: IconCards },
  { path: '/learn/shop', key: 'shop', icon: IconBag },
  { path: '/learn/profile', key: 'profile', icon: IconUser },
] as const;
// Only rendered for accounts the API flags as admin (ADMIN_EMAILS); the API also refuses everyone else.
const ADMIN_NAV = [{ path: '/learn/analytics', key: 'analytics', icon: IconChart }] as const;

const ITEM = 'flex min-h-10 items-center gap-3 rounded-lg px-[11px] py-2 text-left transition-colors';

function isActive(path: string, target: string) {
  if (target === '/learn') return path === '/learn' || ![...NAV.slice(1), ...ADMIN_NAV].some((n) => path.startsWith(n.path));
  return path.startsWith(target);
}

export function AppShell({ catalog, children }: { catalog: CatalogSummary; children: ReactNode }) {
  const { t, href } = useI18n();
  const pathname = usePathname();
  const path = stripLocale(pathname);
  const router = useRouter();
  const qc = useQueryClient();
  const me = useMe();
  const guest = useGuest();
  const signInHref = useSignInHref();
  const stats = useStats();
  const nav = me.data?.isAdmin ? [...NAV, ...ADMIN_NAV] : NAV;
  // Wide state lives on <html data-sidebar> (set before paint from localStorage); React mirrors it for aria/tooltips.
  const [wide, setWide] = useState(false);
  useEffect(() => setWide(document.documentElement.dataset.sidebar === 'wide'), []);
  function toggleSidebar() {
    const next = !wide;
    setWide(next);
    if (next) document.documentElement.dataset.sidebar = 'wide'; else delete document.documentElement.dataset.sidebar;
    try { localStorage.setItem('rm:sidebar', next ? 'wide' : 'narrow'); } catch {}
  }

  // Course and lesson pages stay open to visitors (lib/access.ts); only account pages send them to sign in.
  useEffect(() => {
    if (guest && needsAccount(path)) router.replace(signInHref);
  }, [guest, path, router, signInHref]);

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
    ...(parts[0] === 'shop' ? [{ label: t.nav.shop, path: '/learn/shop' }] : []),
    ...(parts[0] === 'profile' ? [{ label: t.nav.profile, path: '/learn/profile' }] : []),
    ...(parts[0] === 'analytics' ? [{ label: t.nav.analytics, path: '/learn/analytics' }] : []),
    ...(course ? [{ label: course.title, path: `/learn/${course.slug}` }] : []),
    ...(course && parts[1] ? [{ label: parts[1] === 'quiz' ? t.course.reviewQuiz : course.lessons.find((l) => l.slug === parts[1])?.title ?? parts[1], path }] : []),
  ];

  return (
    <CatalogProvider catalog={catalog}>
      <div className="flex min-h-dvh">
        <aside id="sidebar" className="rm-sidebar sticky top-0 hidden h-dvh w-16 shrink-0 flex-col gap-2 overflow-hidden border-r border-line bg-surface px-3 py-4 md:flex">
          <span className="rm-narrow self-center"><Logo compact href={href('/learn')} /></span>
          <span className="rm-wide whitespace-nowrap px-1.5"><Logo href={href('/learn')} /></span>
          <nav className="mt-6 flex flex-col gap-1" aria-label={t.nav.main}>
            {nav.map(({ path: p, key, icon: Icon }) => (
              <Link key={p} href={href(p)} title={wide ? undefined : t.nav[key]} aria-current={isActive(path, p) ? 'page' : undefined}
                className={`${ITEM} ${isActive(path, p) ? 'bg-surface-3 text-accent' : 'text-muted hover:bg-surface-2 hover:text-ink'}`}>
                <Icon className="shrink-0" />
                <span className="rm-narrow sr-only">{t.nav[key]}</span>
                <span className="rm-wide whitespace-nowrap text-sm font-medium">{t.nav[key]}</span>
              </Link>
            ))}
          </nav>
          <div className="mt-auto flex flex-col gap-1">
            <button onClick={toggleSidebar} aria-expanded={wide} aria-controls="sidebar" title={wide ? undefined : t.nav.expand}
              className={`${ITEM} text-muted hover:bg-surface-2 hover:text-ink`}>
              <IconSidebar className="rm-flip shrink-0" />
              <span className="rm-narrow sr-only">{t.nav.expand}</span>
              <span className="rm-wide whitespace-nowrap text-sm">{t.nav.collapse}</span>
            </button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-line bg-bg/85 px-4 backdrop-blur md:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <span className="shrink-0 md:hidden"><Logo compact href={href('/learn')} /></span>
              <nav aria-label="Breadcrumb" className="hidden min-w-0 truncate font-mono text-xs text-muted sm:block">
                ~/{crumbs.map((c, i, all) => (
                  <span key={c.path}>
                    {i > 0 && '/'}
                    {i === all.length - 1 ? <span className="text-ink">{c.label}</span> : <Link href={href(c.path)} className="hover:text-ink">{c.label}</Link>}
                  </span>
                ))}
              </nav>
            </div>
            <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
              {stats.data && (
                <>
                  {stats.data.dueCards > 0 && (
                    <Link href={href('/learn/review')} className="pill tap border-info/40 text-info hover:border-info max-[420px]:hidden" title={t.header.dueTitle}>
                      <IconCards width={13} height={13} />{stats.data.dueCards}
                    </Link>
                  )}
                  <Link href={href('/learn/shop')} className="pill tap hover:border-line-strong max-[420px]:hidden" title={t.header.coinsTitle}>
                    <IconCoin width={13} height={13} className="text-amber" />{stats.data.coins.toLocaleString()}
                  </Link>
                  <Link href={href('/learn/profile')} className="pill tap gap-2.5 hover:border-line-strong">
                    <span className="inline-flex items-center gap-1 max-[420px]:hidden" title={t.header.xpTitle}><IconBolt width={13} height={13} className="text-accent" />{stats.data.xp.toLocaleString()}</span>
                    <span className="inline-flex items-center gap-1" title={stats.data.activeToday ? t.header.streakKept : t.header.streakTodo}>
                      <IconFlame width={13} height={13} className={stats.data.activeToday ? 'text-amber' : 'text-faint'} />{t.header.days(stats.data.streak)}
                    </span>
                  </Link>
                </>
              )}
              <button onClick={() => window.dispatchEvent(new Event('rm:search'))} title={`${t.nav.search} (Ctrl+K)`} aria-label={t.nav.search}
                className="ml-1 flex h-10 min-w-10 items-center justify-center gap-2 rounded-lg px-2 text-muted hover:bg-surface-2 hover:text-ink">
                <IconSearch width={16} height={16} />
                <kbd className="hidden font-mono text-[10px] text-faint xl:inline">Ctrl K</kbd>
              </button>
              <LanguageMenu />
              <SettingsMenu />
              {me.data && <AccountMenu user={me.data} onSignOut={logout} />}
              {guest && <Link href={signInHref} className="btn-primary ml-1 min-h-9 px-3 text-sm">{t.nav.signIn}</Link>}
            </div>
          </header>

          <main className="flex-1 pb-24 md:pb-0">{children}</main>
        </div>

        <nav aria-label={t.nav.main} className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
          {nav.map(({ path: p, key, icon: Icon }) => (
            <Link key={p} href={href(p)} aria-current={isActive(path, p) ? 'page' : undefined}
              className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] ${isActive(path, p) ? 'text-accent' : 'text-muted'}`}>
              <Icon />{t.nav[key]}
            </Link>
          ))}
        </nav>

        <SearchPalette />
        {/* Signed-in only: a visitor arriving on a lesson from search should see the lesson, not a modal. */}
        {me.data && <Tour />}
      </div>
    </CatalogProvider>
  );
}

/** Avatar button in the header: the learner's name and email, Profile, and Sign out. */
function AccountMenu({ user, onSignOut }: { user: User; onSignOut: () => void }) {
  const { t, href } = useI18n();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useDismiss(box, open, () => setOpen(false));
  const item = 'flex min-h-10 w-full items-center gap-3 rounded-md px-3 text-left text-sm text-ink-2 hover:bg-surface-2 hover:text-ink';
  return (
    <div ref={box} className="relative ml-1">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" aria-label={t.nav.account} title={user.name}
        className="tap grid place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-accent">
        <Avatar user={user} />
      </button>
      {open && (
        <>
          <div role="menu" aria-label={t.nav.account} className="card absolute top-11 right-0 z-50 w-60 border-line-strong p-1.5 shadow-2xl shadow-black/30">
            <div className="px-3 pt-2 pb-2.5">
              <div className="truncate text-sm font-medium text-ink">{user.name}</div>
              {user.equipped?.title && <TitleTag id={user.equipped.title} className="mt-0.5 block truncate text-[11px]" />}
              <div className="truncate font-mono text-[11px] text-muted">{user.email}</div>
            </div>
            <div className="border-t border-line pt-1.5">
              <Link role="menuitem" href={href('/learn/profile')} onClick={() => setOpen(false)} className={item}><IconUser width={16} height={16} />{t.nav.profile}</Link>
              <button role="menuitem" onClick={() => { setOpen(false); onSignOut(); }} className={item}><IconLogout width={16} height={16} />{t.nav.signOut}</button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
