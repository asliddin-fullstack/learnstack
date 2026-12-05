'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '@/lib/api';
import { useMe, useStats } from '@/lib/hooks';
import { IconBolt, IconCards, IconFlame, IconHome, IconLogout, IconUser } from './Icons';
import { Logo } from './Logo';

const NAV = [
  { href: '/learn', label: 'Dashboard', icon: IconHome },
  { href: '/learn/review', label: 'Review', icon: IconCards },
  { href: '/learn/profile', label: 'Profile', icon: IconUser },
];

function isActive(pathname: string, href: string) {
  if (href === '/learn') return pathname === '/learn' || !NAV.slice(1).some((n) => pathname.startsWith(n.href));
  return pathname.startsWith(href);
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const qc = useQueryClient();
  const me = useMe();
  const stats = useStats();

  useEffect(() => {
    if (me.error instanceof ApiError && me.error.status === 401) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [me.error, pathname, router]);

  async function logout() {
    await api('/auth/logout', { method: 'POST', body: {} }).catch(() => {});
    qc.clear();
    router.replace('/');
  }

  const crumbs = pathname.split('/').filter(Boolean);

  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 hidden h-dvh w-16 shrink-0 flex-col items-center gap-2 border-r border-line bg-surface py-4 md:flex">
        <Logo compact />
        <nav className="mt-6 flex flex-col gap-1" aria-label="Main">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} title={label} aria-label={label}
              className={`grid size-10 place-items-center rounded-lg transition-colors ${isActive(pathname, href) ? 'bg-surface-3 text-accent' : 'text-muted hover:bg-surface-2 hover:text-ink'}`}>
              <Icon />
            </Link>
          ))}
        </nav>
        <button onClick={logout} title="Sign out" aria-label="Sign out" className="mt-auto grid size-10 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink">
          <IconLogout />
        </button>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-line bg-bg/85 px-5 backdrop-blur md:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <span className="md:hidden"><Logo compact /></span>
            <div className="truncate font-mono text-xs text-muted">
              ~/{crumbs.map((c, i) => (
                <span key={i}>
                  {i > 0 && '/'}
                  <span className={i === crumbs.length - 1 ? 'text-ink' : ''}>{c}</span>
                </span>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {stats.data && (
              <>
                <span className="pill" title="Experience points"><IconBolt width={13} height={13} className="text-accent" />{stats.data.xp.toLocaleString()} xp</span>
                <span className="pill" title={stats.data.activeToday ? 'Streak kept today' : 'Earn XP today to keep your streak'}>
                  <IconFlame width={13} height={13} className={stats.data.activeToday ? 'text-amber' : 'text-faint'} />{stats.data.streak}d
                </span>
                <Link href="/learn/review" className="pill hidden hover:border-line-strong sm:inline-flex" title="Flashcards due">
                  <IconCards width={13} height={13} className="text-info" />{stats.data.dueCards} due
                </Link>
              </>
            )}
            {me.data?.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={me.data.avatarUrl} alt="" referrerPolicy="no-referrer" className="ml-1 size-8 rounded-full border border-line-strong" />
            ) : me.data ? (
              <span className="ml-1 grid size-8 place-items-center rounded-full border border-line-strong bg-surface-2 text-xs font-semibold">{me.data.name[0]}</span>
            ) : null}
          </div>
        </header>

        <main className="flex-1 pb-20 md:pb-0">{children}</main>
      </div>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-line bg-surface py-2 md:hidden">
        {NAV.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className={`flex flex-col items-center gap-0.5 px-4 text-[11px] ${isActive(pathname, href) ? 'text-accent' : 'text-muted'}`}>
            <Icon />{label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
