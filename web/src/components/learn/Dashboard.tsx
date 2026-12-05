'use client';
import Link from 'next/link';
import type { CatalogSummary } from '@/lib/content';
import { useMe, useProgress, useStats } from '@/lib/hooks';
import { IconArrowRight, IconCheck } from '../Icons';
import { Heatmap } from './Heatmap';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export function Dashboard({ catalog }: { catalog: CatalogSummary }) {
  const me = useMe();
  const stats = useStats();
  const progress = useProgress();
  const done = new Set(progress.data?.lessons ?? []);

  const all = catalog.flatMap((c) => c.lessons.map((l) => ({ ...l, course: c })));
  const nextLesson = all.find((l) => !done.has(l.id));
  const s = stats.data;
  const pct = s ? Math.round(((s.xp - s.floor) / (s.next - s.floor)) * 100) : 0;

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 md:px-8 md:py-10">
      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <section className="card flex flex-col justify-between gap-8 p-6 md:p-7">
          <div>
            <p className="text-sm text-muted">{greeting()}{me.data ? `, ${me.data.name.split(' ')[0]}` : ''}.</p>
            {nextLesson ? (
              <>
                <div className="label mt-6">{done.size ? 'Continue with' : 'Start with'}</div>
                <h1 className="mt-2 text-2xl font-semibold tracking-tight md:text-3xl">{nextLesson.title}</h1>
                <p className="mt-1.5 font-mono text-xs text-muted">{nextLesson.course.title} · {nextLesson.n} · {nextLesson.minutes} min</p>
                <Link href={`/learn/${nextLesson.id}`} className="btn-primary mt-6">
                  {done.size ? 'Resume' : 'Begin'}<IconArrowRight width={16} height={16} />
                </Link>
              </>
            ) : progress.data ? (
              <h1 className="mt-6 text-2xl font-semibold tracking-tight">You have finished the whole route.</h1>
            ) : (
              <div className="mt-6 h-24 animate-pulse rounded-lg bg-surface-2" />
            )}
          </div>
          <div>
            <div className="flex justify-between font-mono text-xs text-muted">
              <span>Level {s?.level ?? '–'}</span>
              <span>{s ? `${s.xp.toLocaleString()} / ${s.next.toLocaleString()} xp` : ''}</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-3" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progress to next level">
              <div className="h-full rounded-full bg-accent transition-[width] duration-700" style={{ width: `${pct}%` }} />
            </div>
          </div>
        </section>

        <section className="card p-6 md:p-7">
          <div className="flex items-start justify-between">
            <div>
              <div className="label">Activity</div>
              <div className="mt-2 text-2xl font-semibold">{s?.streak ?? 0}<span className="ml-1 text-sm font-normal text-muted">day streak</span></div>
            </div>
            <div className="text-right font-mono text-xs text-muted">
              <div>best {s?.longestStreak ?? 0}d</div>
              <div className="mt-1">{s?.lessonsCompleted ?? 0} lessons</div>
            </div>
          </div>
          <div className="mt-5">{s ? <Heatmap activity={s.activity} /> : <div className="h-28 animate-pulse rounded bg-surface-2" />}</div>
          {s && s.dueCards > 0 && (
            <Link href="/learn/review" className="mt-5 flex items-center justify-between rounded-lg border border-line px-4 py-3 text-sm hover:border-line-strong">
              <span><span className="font-mono text-info">{s.dueCards}</span> flashcards due</span>
              <IconArrowRight width={15} height={15} className="text-muted" />
            </Link>
          )}
        </section>
      </div>

      <div className="mt-12 flex items-baseline justify-between">
        <h2 className="label">The route · {catalog.length} courses</h2>
        <span className="font-mono text-xs text-muted">{done.size}/{all.length} lessons</span>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {catalog.map((c) => {
          const count = c.lessons.filter((l) => done.has(l.id)).length;
          const complete = count === c.lessons.length;
          const current = nextLesson?.course.slug === c.slug;
          return (
            <Link key={c.slug} href={`/learn/${c.slug}`}
              className={`card group flex flex-col gap-4 p-4 transition-colors hover:border-line-strong ${current ? 'border-accent/50' : ''}`}>
              <div className="flex items-start justify-between gap-3">
                <span className={`font-mono text-xs ${complete ? 'text-accent' : current ? 'text-accent' : 'text-faint'}`}>{String(c.n).padStart(2, '0')}</span>
                {complete ? <IconCheck width={15} height={15} className="text-accent" /> : current ? <span className="font-mono text-[10px] text-accent uppercase">now</span> : null}
              </div>
              <div className="font-medium leading-snug text-ink group-hover:text-white">{c.title}</div>
              <div>
                <div className="h-1 overflow-hidden rounded-full bg-surface-3">
                  <div className="h-full bg-accent" style={{ width: `${(count / c.lessons.length) * 100}%` }} />
                </div>
                <div className="mt-2 font-mono text-[11px] text-muted">{count}/{c.lessons.length} lessons</div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
