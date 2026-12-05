'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { useMe, useProgress, useStats } from '@/lib/hooks';
import { IconArrowRight, IconCheck } from '../Icons';
import { LAST_LESSON_KEY, useCatalog } from './CatalogContext';
import { Heatmap } from './Heatmap';
import { byTrack } from '@/lib/tracks';

export function Dashboard() {
  const { t, href, locale } = useI18n();
  const catalog = useCatalog();
  const me = useMe();
  const stats = useStats();
  const progress = useProgress();
  const done = new Set(progress.data?.lessons ?? []);
  const [lastId, setLastId] = useState<string | null>(null);
  const [hour, setHour] = useState<number | null>(null);
  useEffect(() => {
    setLastId(localStorage.getItem(LAST_LESSON_KEY));
    setHour(new Date().getHours());
  }, []);

  const all = catalog.flatMap((c) => c.lessons.map((l) => ({ ...l, course: c })));
  // Continue the lesson last opened if it is unfinished; otherwise the first unfinished lesson on the route.
  const last = all.find((l) => l.id === lastId && !done.has(l.id));
  const nextLesson = last ?? all.find((l) => !done.has(l.id));
  const s = stats.data;
  const pct = s ? Math.round(((s.xp - s.floor) / (s.next - s.floor)) * 100) : 0;
  const greeting = hour === null ? '' : hour < 12 ? t.dashboard.morning : hour < 18 ? t.dashboard.afternoon : t.dashboard.evening;
  const fmt = (n: number) => n.toLocaleString(locale);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-10">
      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <section className="card flex flex-col justify-between gap-8 p-5 md:p-7">
          <div>
            <p className="min-h-5 text-sm text-muted">{greeting}{greeting && me.data ? `, ${me.data.name.split(' ')[0]}` : ''}{greeting && '.'}</p>
            {nextLesson ? (
              <>
                <div className="label mt-6">{last ? t.dashboard.continueWith : done.size ? t.dashboard.upNext : t.dashboard.startWith}</div>
                <h1 className="mt-2 text-2xl font-semibold tracking-tight md:text-3xl">{nextLesson.title}</h1>
                <p className="mt-1.5 font-mono text-xs text-muted">{nextLesson.course.title} · {nextLesson.n} · {t.common.min(nextLesson.minutes)}</p>
                <Link href={href(`/learn/${nextLesson.id}`)} className="btn-primary mt-6 min-h-11 px-5">
                  {done.size || last ? t.dashboard.resume : t.dashboard.begin}<IconArrowRight width={16} height={16} />
                </Link>
              </>
            ) : progress.data ? (
              <h1 className="mt-6 text-2xl font-semibold tracking-tight">{t.dashboard.finished}</h1>
            ) : (
              <div className="mt-6 h-24 animate-pulse rounded-lg bg-surface-2" />
            )}
          </div>
          <div>
            <div className="flex justify-between font-mono text-xs text-muted">
              <span>{t.dashboard.level(s?.level ?? '–')}</span>
              <span>{s ? t.dashboard.xpOf(fmt(s.xp), fmt(s.next)) : ''}</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-3" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={t.dashboard.levelProgress}>
              <div className="h-full rounded-full bg-accent transition-[width] duration-700" style={{ width: `${pct}%` }} />
            </div>
          </div>
        </section>

        <section className="card p-5 md:p-7">
          <div className="flex items-start justify-between">
            <div>
              <div className="label">{t.dashboard.activity}</div>
              <div className="mt-2 text-2xl font-semibold">{s?.streak ?? 0}<span className="ml-1 text-sm font-normal text-muted">{t.dashboard.dayStreak(s?.streak ?? 0)}</span></div>
            </div>
            <div className="text-right font-mono text-xs text-muted">
              <div>{t.dashboard.best(s?.longestStreak ?? 0)}</div>
              <div className="mt-1">{t.common.lessons(s?.lessonsCompleted ?? 0)}</div>
            </div>
          </div>
          <div className="mt-5">{s ? <Heatmap activity={s.activity} /> : <div className="h-28 animate-pulse rounded bg-surface-2" />}</div>
          {s && s.dueCards > 0 && (
            <Link href={href('/learn/review')} className="mt-5 flex min-h-11 items-center justify-between rounded-lg border border-line px-4 py-3 text-sm hover:border-line-strong">
              <span className="text-info">{t.dashboard.cardsDue(s.dueCards)}</span>
              <IconArrowRight width={15} height={15} className="text-muted" />
            </Link>
          )}
        </section>
      </div>

      <div className="mt-12 flex items-baseline justify-between gap-4">
        <h2 className="label">{t.dashboard.route(catalog.length)}</h2>
        <span className="font-mono text-xs text-muted">{t.common.lessonsOf(done.size, all.length)}</span>
      </div>
      <nav aria-label={t.dashboard.route(catalog.length)} className="mt-4 flex flex-wrap gap-2">
        {byTrack(catalog).map(({ track }) => (
          <a key={track} href={`#track-${track}`} className="pill hover:border-line-strong hover:text-ink">{t.common.tracks[track]}</a>
        ))}
      </nav>
      {byTrack(catalog).map(({ track, courses }) => {
        const lessons = courses.flatMap((c) => c.lessons);
        const doneHere = lessons.filter((l) => done.has(l.id)).length;
        return (
      <section key={track} id={`track-${track}`} aria-labelledby={`track-${track}-title`} className="mt-8 scroll-mt-20">
        <div className="flex items-center gap-4">
          <h3 id={`track-${track}-title`} className="text-sm font-semibold text-ink">{t.common.tracks[track]}</h3>
          <div className="h-1 max-w-40 flex-1 overflow-hidden rounded-full bg-surface-3" aria-hidden>
            <div className="h-full bg-accent" style={{ width: `${(doneHere / lessons.length) * 100}%` }} />
          </div>
          <span className="font-mono text-[11px] text-muted">{t.common.lessonsOf(doneHere, lessons.length)}</span>
        </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {courses.map((c) => {
          const count = c.lessons.filter((l) => done.has(l.id)).length;
          const complete = count === c.lessons.length;
          const current = nextLesson?.course.slug === c.slug;
          return (
            <Link key={c.slug} href={href(`/learn/${c.slug}`)}
              className={`card group flex flex-col gap-4 p-4 transition-colors hover:border-line-strong ${current ? 'border-accent/50' : ''}`}>
              <div className="flex items-start justify-between gap-3">
                <span className={`font-mono text-xs ${complete || current ? 'text-accent' : 'text-faint'}`}>{String(c.n).padStart(2, '0')}</span>
                {complete ? <IconCheck width={15} height={15} className="text-accent" /> : current ? <span className="font-mono text-[10px] text-accent uppercase">{t.dashboard.now}</span> : null}
              </div>
              <div className="font-medium leading-snug text-ink group-hover:text-accent">{c.title}{c.optional && <span className="ml-2 font-mono text-[10px] font-normal text-faint uppercase">{t.common.optional}</span>}</div>
              <div>
                <div className="h-1 overflow-hidden rounded-full bg-surface-3">
                  <div className="h-full bg-accent" style={{ width: `${(count / c.lessons.length) * 100}%` }} />
                </div>
                <div className="mt-2 font-mono text-[11px] text-muted">{t.common.lessonsOf(count, c.lessons.length)}</div>
              </div>
            </Link>
          );
        })}
      </div>
      </section>
        );
      })}
    </div>
  );
}
