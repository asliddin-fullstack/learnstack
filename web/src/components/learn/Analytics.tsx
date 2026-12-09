'use client';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useI18n } from '@/i18n/I18nProvider';
import { api, ApiError } from '@/lib/api';
import { useMe } from '@/lib/hooks';

interface AdminStats {
  totals: {
    users: number; new7: number; new30: number; activeToday: number; active7: number; active30: number;
    lessonsDone: number; quizzesTaken: number; quizAttempts: number; tasksPassed: number; cardsReviewed: number; xp: number;
  };
  days: { date: string; active: number; xp: number; signups: number }[];
  courses: { slug: string; title: string; lessons: number; completions: number }[];
  topLessons: { id: string; title: string; count: number }[];
  hardestQuizzes: { id: string; title: string; takers: number; avgPct: number }[];
  recentUsers: { id: string; name: string; joined: string; xp: number; lastActive: string | null; lessons: number }[];
}

/** Owner-only analytics. The sidebar link only exists for admins, and the API answers 404 to everyone else. */
export function Analytics() {
  const { href } = useI18n();
  const me = useMe();
  const isAdmin = me.data?.isAdmin === true;
  const stats = useQuery({
    queryKey: ['admin-stats'],
    queryFn: () => api<AdminStats>('/admin/stats'),
    enabled: isAdmin,
    retry: false,
    refetchInterval: 60_000,
  });

  if (me.isPending) return <Skeleton />;
  if (!isAdmin || (stats.error instanceof ApiError && stats.error.status === 404)) return <NotFound />;
  if (stats.error) return <p className="px-8 py-10 text-sm text-danger">Could not load analytics: {stats.error.message}</p>;
  if (!stats.data) return <Skeleton />;

  const { totals: t, days, courses, topLessons, hardestQuizzes, recentUsers } = stats.data;
  const tiles: [string, number | string, string?][] = [
    ['Learners', t.users, `+${t.new7} this week · +${t.new30} in 30 days`],
    ['Active today', t.activeToday],
    ['Active · 7 days', t.active7],
    ['Active · 30 days', t.active30, t.users ? `${Math.round((100 * t.active30) / t.users)}% of all learners` : undefined],
    ['Lessons completed', t.lessonsDone],
    ['Quizzes taken', t.quizzesTaken, `${t.quizAttempts} attempts`],
    ['Code tasks passed', t.tasksPassed],
    ['Cards reviewed', t.cardsReviewed],
    ['Total XP earned', t.xp.toLocaleString()],
  ];
  const link = (path: string, label: string) => <Link key={path} href={href(`/learn/${path}`)} className="hover:text-accent">{label}</Link>;

  return (
    <div className="mx-auto max-w-5xl px-5 py-10 md:px-8">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Analytics</h1>
        <p className="font-mono text-xs text-muted">Only visible to you · refreshes every minute</p>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {tiles.map(([label, value, hint]) => (
          <div key={label} className="card p-4">
            <div className="label">{label}</div>
            <div className="mt-1.5 text-xl font-semibold">{value}</div>
            {hint && <div className="mt-1 text-xs text-muted">{hint}</div>}
          </div>
        ))}
      </div>

      <section className="card mt-6 p-6">
        <h2 className="label">Last 30 days</h2>
        <DailyChart days={days} />
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Table title="Courses by completed lessons" empty="No lessons completed yet."
          head={['Course', 'Completions']}
          rows={courses.map((c) => [link(c.slug, c.title), c.completions])} />
        <Table title="Most completed lessons" empty="No lessons completed yet."
          head={['Lesson', 'Learners']}
          rows={topLessons.map((l) => [link(l.id, l.title), l.count])} />
        <Table title="Hardest quizzes (lowest average best score)" empty="No quizzes taken yet."
          head={['Lesson', 'Avg score', 'Takers']}
          rows={hardestQuizzes.map((q) => [link(q.id, q.title), `${q.avgPct}%`, q.takers])} />
        <Table title="Newest learners" empty="No learners yet."
          head={['Name', 'Joined', 'Lessons', 'XP', 'Last active']}
          rows={recentUsers.map((u) => [u.name, new Date(u.joined).toLocaleDateString(), u.lessons, u.xp, u.lastActive ?? '—'])} />
      </div>
    </div>
  );
}

function DailyChart({ days }: { days: AdminStats['days'] }) {
  const max = Math.max(1, ...days.map((d) => Math.max(d.active, d.signups)));
  const W = 600, H = 160, slot = W / days.length, bw = slot - 4;
  return (
    <figure className="mt-4">
      <svg viewBox={`0 0 ${W} ${H + 18}`} className="h-auto w-full" role="img"
        aria-label={`Daily active learners and sign-ups, ${days[0]?.date} to ${days.at(-1)?.date}`}>
        {days.map((d, i) => {
          const x = i * slot;
          const ha = (d.active / max) * H, hs = (d.signups / max) * H;
          return (
            <g key={d.date}>
              <title>{`${d.date}: ${d.active} active, ${d.signups} new, ${d.xp} XP`}</title>
              <rect x={x} y={0} width={slot} height={H} fill="transparent" />
              {d.active > 0 && <rect x={x} y={H - Math.max(ha, 2)} width={bw} height={Math.max(ha, 2)} rx={2} className="fill-accent/70" />}
              {d.signups > 0 && <rect x={x + bw * 0.3} y={H - Math.max(hs, 2)} width={bw * 0.4} height={Math.max(hs, 2)} rx={1} className="fill-info" />}
              {i % 7 === 0 && <text x={x} y={H + 14} className="fill-muted font-mono text-[10px]">{d.date.slice(5)}</text>}
            </g>
          );
        })}
        <line x1={0} x2={W} y1={H} y2={H} className="stroke-line" />
      </svg>
      <figcaption className="mt-2 flex flex-wrap gap-4 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-accent/70" />Active learners</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-info" />New sign-ups</span>
        <span>Peak: {max} · hover a day for details</span>
      </figcaption>
    </figure>
  );
}

function Table({ title, head, rows, empty }: { title: string; head: string[]; rows: ReactNode[][]; empty: string }) {
  return (
    <section className="card overflow-hidden">
      <h2 className="label px-5 pt-5">{title}</h2>
      {rows.length === 0 ? <p className="px-5 py-6 text-sm text-muted">{empty}</p> : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-line text-left text-xs text-muted">
              {head.map((h, i) => <th key={h} scope="col" className={`px-5 py-2 font-medium ${i ? 'text-right' : ''}`}>{h}</th>)}
            </tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-b border-line last:border-0">
                  {r.map((c, j) => <td key={j} className={`px-5 py-2 ${j ? 'whitespace-nowrap text-right font-mono text-xs text-ink-2' : 'text-ink'}`}>{c}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function Skeleton() {
  return (
    <div className="mx-auto max-w-5xl px-5 py-10 md:px-8">
      <div className="h-8 w-40 animate-pulse rounded bg-surface" />
      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {Array.from({ length: 9 }, (_, i) => <div key={i} className="h-20 animate-pulse rounded-xl bg-surface" />)}
      </div>
    </div>
  );
}

/** Same as any unknown page, so the route gives nothing away to other learners. */
function NotFound() {
  const { t, href } = useI18n();
  return (
    <div className="mx-auto max-w-xl px-5 py-24 text-center">
      <div className="font-mono text-sm text-muted">404</div>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">{t.notFound.title}</h1>
      <Link href={href('/learn')} className="btn-ghost mt-6">{t.common.backToDashboard}</Link>
    </div>
  );
}
