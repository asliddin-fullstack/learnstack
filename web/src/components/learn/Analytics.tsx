'use client';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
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

const compact = (n: number) => new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
const full = (n: number) => n.toLocaleString('en');
const shortDate = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString('en', { month: 'short', day: 'numeric' });
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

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
  if (stats.error && !stats.data) return <p className="page-wide text-sm text-danger">Could not load analytics: {stats.error.message}</p>;
  if (!stats.data) return <Skeleton />;

  const { totals: t, days, courses, hardestQuizzes, recentUsers } = stats.data;
  // Learners on each day: today's total minus everyone who signed up after that day.
  const learnersByDay = days.map((_, i) => t.users - sum(days.slice(i + 1).map((d) => d.signups)));
  const xpWeek = sum(days.slice(-7).map((d) => d.xp));
  const link = (path: string, label: string) => <Link href={href(`/learn/${path}`)} className="hover:text-accent">{label}</Link>;
  const topCourses = courses.filter((c) => c.completions > 0).sort((a, b) => b.completions - a.completions).slice(0, 8);

  return (
    <div className="page-wide">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="page-title">Analytics</h1>
        <p className="font-mono text-xs text-muted">
          Only visible to you · updated {new Date(stats.dataUpdatedAt).toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' })}
        </p>
      </div>

      {/* One strip, hairlines between the tiles (the gap shows the line color). */}
      <section aria-label="Summary" className="card mt-8 grid gap-px overflow-hidden bg-line sm:grid-cols-2 lg:grid-cols-4">
        <Tile label="Learners" value={full(t.users)} note={`+${t.new7} this week · +${t.new30} in 30 days`} trend={learnersByDay} />
        <Tile label="Active this week" value={full(t.active7)} note={`${t.activeToday} today · ${t.active30} in 30 days`} trend={days.map((d) => d.active)} />
        <Tile label="Lessons completed" value={full(t.lessonsDone)}>
          <dl className="mt-3 space-y-1 font-mono text-xs text-muted">
            {([['Quizzes', t.quizzesTaken, `${t.quizAttempts} attempts`], ['Code tasks', t.tasksPassed, undefined], ['Cards reviewed', t.cardsReviewed, undefined]] as const).map(([k, v, title]) => (
              <div key={k} className="flex justify-between gap-3" title={title}><dt>{k}</dt><dd className="text-ink-2 tabular-nums">{full(v)}</dd></div>
            ))}
          </dl>
        </Tile>
        <Tile label="XP earned" value={compact(t.xp)} note={`+${full(xpWeek)} this week`} trend={days.map((d) => d.xp)} />
      </section>

      <section className="card mt-6 p-5 md:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-medium text-ink">Daily active learners</h2>
          <span className="font-mono text-xs text-muted">last 30 days</span>
        </div>
        <ActiveChart days={days} />
      </section>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
        <Panel title="Top courses" sub="completed lessons" empty={topCourses.length ? null : 'No lessons completed yet.'}>
          <BarList rows={topCourses.map((c) => ({ key: c.slug, label: link(c.slug, c.title), value: c.completions, max: topCourses[0].completions, text: full(c.completions) }))} />
        </Panel>
        <Panel title="Hardest quizzes" sub="average best score" empty={hardestQuizzes.length ? null : 'No quizzes taken yet.'}>
          <BarList rows={hardestQuizzes.slice(0, 8).map((q) => ({ key: q.id, label: link(q.id, q.title), value: q.avgPct, max: 100, text: `${q.avgPct}%`, title: `${q.takers} taker${q.takers === 1 ? '' : 's'}` }))} />
        </Panel>
      </div>

      <Panel className="mt-6" title="Newest learners" empty={recentUsers.length ? null : 'No learners yet.'}>
        <div className="-mx-5 overflow-x-auto md:-mx-6">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs text-muted">
                {['Name', 'Joined', 'Lessons', 'XP', 'Last active'].map((h, i) => (
                  <th key={h} scope="col" className={`px-5 py-2 font-medium whitespace-nowrap md:px-6 ${i ? 'text-right' : ''}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {recentUsers.map((u) => (
                <tr key={u.id} className="border-b border-line last:border-0">
                  <td className="px-5 py-2.5 text-ink md:px-6">{u.name}</td>
                  {[shortDate(u.joined), full(u.lessons), full(u.xp), u.lastActive ? shortDate(u.lastActive) : '—'].map((c, j) => (
                    <td key={j} className="px-5 py-2.5 text-right font-mono text-xs whitespace-nowrap text-ink-2 tabular-nums md:px-6">{c}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

/** One stat in the summary strip: label, value, a short note and a 30-day trend. */
function Tile({ label, value, note, trend, children }: { label: string; value: string; note?: string; trend?: number[]; children?: ReactNode }) {
  return (
    <div className="flex flex-col bg-surface p-5">
      <div className="text-sm text-muted">{label}</div>
      <div className="mt-1 text-3xl font-semibold tracking-tight text-ink">{value}</div>
      {note && <div className="mt-1 text-xs text-muted">{note}</div>}
      {trend && <Sparkline values={trend} />}
      {children}
    </div>
  );
}

/** 30 days in the de-emphasis gray, the last 7 in the accent: "this week" against the month. */
function Sparkline({ values }: { values: number[] }) {
  const max = Math.max(1, ...values), min = Math.min(0, ...values), n = values.length;
  const pt = (v: number, i: number) => `${(i / Math.max(1, n - 1)) * 100},${26 - ((v - min) / (max - min || 1)) * 24}`;
  const week = values.slice(-7).map((v, i) => pt(v, n - Math.min(7, n) + i)).join(' ');
  return (
    <svg viewBox="0 0 100 28" preserveAspectRatio="none" className="mt-auto h-11 w-full pt-3" aria-hidden="true">
      <polyline points={values.map(pt).join(' ')} fill="none" className="stroke-faint" strokeWidth={1.5} vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
      <polyline points={week} fill="none" className="stroke-accent" strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

/** Round an axis maximum up to 1, 2 or 5 × 10ⁿ, made even so the middle gridline is a whole number of people. */
function niceMax(v: number) {
  const p = 10 ** Math.floor(Math.log10(Math.max(1, v)));
  const m = [1, 2, 5, 10].map((k) => k * p).find((k) => k >= v) ?? v;
  return Math.max(2, m % 2 ? m + 1 : m);
}

/** Columns for one series; hover or the arrow keys read a day, and a table view carries every value. */
function ActiveChart({ days }: { days: AdminStats['days'] }) {
  const [hover, setHover] = useState<number | null>(null);
  if (!days.length) return <p className="mt-4 text-sm text-muted">No activity yet.</p>;
  const top = niceMax(Math.max(...days.map((d) => d.active)));
  const W = 960, H = 200, L = 30, slot = (W - L) / days.length, bw = Math.min(24, slot - 2);
  const y = (v: number) => H - (v / top) * H;
  const d = hover === null ? null : days[hover];
  // A column with a 4px rounded top and a square foot on the baseline.
  const col = (v: number, i: number) => {
    const x = L + i * slot + (slot - bw) / 2, h = Math.max(2, H - y(v)), r = Math.min(4, h, bw / 2);
    return `M${x},${H}v${-(h - r)}q0,${-r} ${r},${-r}h${bw - 2 * r}q${r},0 ${r},${r}v${h - r}z`;
  };

  return (
    <figure className="mt-5">
      <div className="relative rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent" tabIndex={0} role="group"
        aria-label={`Daily active learners, ${shortDate(days[0].date)} to ${shortDate(days.at(-1)!.date)}. Arrow keys read each day.`}
        onPointerLeave={() => setHover(null)} onBlur={() => setHover(null)}
        onFocus={() => setHover((h) => h ?? days.length - 1)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') { e.preventDefault(); setHover((h) => Math.max(0, (h ?? days.length) - 1)); }
          if (e.key === 'ArrowRight') { e.preventDefault(); setHover((h) => Math.min(days.length - 1, (h ?? -1) + 1)); }
        }}>
        <svg viewBox={`0 0 ${W} ${H + 22}`} className="h-auto w-full overflow-visible" aria-hidden="true">
          {[0, top / 2, top].map((v) => (
            <g key={v}>
              <line x1={L} x2={W} y1={y(v)} y2={y(v)} className="stroke-line" />
              <text x={L - 8} y={y(v) + 3.5} textAnchor="end" className="fill-muted font-mono text-[11px] tabular-nums">{v}</text>
            </g>
          ))}
          {days.map((day, i) => (
            <g key={day.date} onPointerEnter={() => setHover(i)}>
              <rect x={L + i * slot} y={0} width={slot} height={H + 22} fill="transparent" />
              {day.active > 0 && <path d={col(day.active, i)} className={`transition-opacity ${hover === null || hover === i ? 'fill-accent' : 'fill-accent opacity-40'}`} />}
              {((i % 7 === 0 && days.length - 1 - i >= 4) || i === days.length - 1) && (
                <text x={L + i * slot + slot / 2} y={H + 17} textAnchor="middle" className="fill-muted font-mono text-[11px]">{shortDate(day.date)}</text>
              )}
            </g>
          ))}
        </svg>
        {d && hover !== null && (
          <div aria-live="polite" className="pointer-events-none absolute -top-2 z-10 w-max -translate-x-1/2 -translate-y-full rounded-lg border border-line-strong bg-surface-2 px-3 py-2 text-xs shadow-lg"
            style={{ left: `${Math.min(90, Math.max(10, ((L + (hover + 0.5) * slot) / W) * 100))}%` }}>
            <div className="text-base font-semibold text-ink">{d.active} <span className="text-xs font-normal text-muted">active</span></div>
            <div className="mt-0.5 text-muted">{shortDate(d.date)} · {d.signups} new · {full(d.xp)} XP</div>
          </div>
        )}
      </div>
      <details className="mt-3 text-xs text-muted">
        <summary className="cursor-pointer select-none hover:text-ink">Show as table</summary>
        <div className="mt-2 max-h-64 overflow-y-auto">
          <table className="w-full font-mono tabular-nums">
            <thead><tr className="text-left">{['Day', 'Active', 'New', 'XP'].map((h, i) => <th key={h} scope="col" className={`py-1 font-medium ${i ? 'text-right' : ''}`}>{h}</th>)}</tr></thead>
            <tbody>{[...days].reverse().map((day) => (
              <tr key={day.date} className="border-t border-line text-ink-2">
                <td className="py-1">{day.date}</td><td className="text-right">{day.active}</td><td className="text-right">{day.signups}</td><td className="text-right">{full(day.xp)}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

function Panel({ title, sub, empty, className = '', children }: { title: string; sub?: string; empty: string | null; className?: string; children: ReactNode }) {
  return (
    <section className={`card p-5 md:p-6 ${className}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-medium text-ink">{title}</h2>
        {sub && <span className="font-mono text-xs text-muted">{sub}</span>}
      </div>
      <div className="mt-4">{empty ? <p className="text-sm text-muted">{empty}</p> : children}</div>
    </section>
  );
}

/** A ranked list: the name, a thin bar on a track, and one number at the end. */
function BarList({ rows }: { rows: { key: string; label: ReactNode; value: number; max: number; text: string; title?: string }[] }) {
  return (
    <ul className="space-y-3.5">
      {rows.map((r) => (
        <li key={r.key} title={r.title}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate text-ink">{r.label}</span>
            <span className="font-mono text-xs text-ink-2 tabular-nums">{r.text}</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-3">
            <div className="h-full rounded-full bg-accent" style={{ width: `${Math.max(2, (r.value / Math.max(1, r.max)) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Skeleton() {
  const bar = 'animate-pulse rounded bg-surface';
  return (
    <div className="page-wide" aria-busy="true">
      <div className={`h-8 w-40 ${bar}`} />
      <div className={`mt-8 h-44 rounded-xl ${bar}`} />
      <div className={`mt-6 h-72 rounded-xl ${bar}`} />
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className={`h-64 rounded-xl ${bar}`} /><div className={`h-64 rounded-xl ${bar}`} />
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
