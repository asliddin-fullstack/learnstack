'use client';
import Link from 'next/link';
import { useI18n } from '@/i18n/I18nProvider';
import type { Progress } from '@/lib/api';
import { byTrack } from '@/lib/tracks';
import type { CatalogSummary } from '@/lib/content';

/** Per track: lessons done, courses finished and quiz accuracy (best scores of the quizzes taken there). */
export function trackStats(catalog: CatalogSummary, progress: Progress) {
  const done = new Set(progress.lessons);
  return byTrack(catalog).map(({ track, courses }) => {
    const ids = courses.flatMap((c) => c.lessons.map((l) => l.id));
    const quizzes = ids.map((id) => progress.quizzes[id]).filter(Boolean);
    const total = quizzes.reduce((n, q) => n + q.total, 0);
    return {
      track,
      lessons: ids.length,
      lessonsDone: ids.filter((id) => done.has(id)).length,
      courses: courses.length,
      coursesDone: courses.filter((c) => c.lessons.every((l) => done.has(l.id))).length,
      accuracy: total ? Math.round((quizzes.reduce((n, q) => n + q.bestScore, 0) / total) * 100) : null,
    };
  });
}

export function TrackProgress({ catalog, progress }: { catalog: CatalogSummary; progress: Progress }) {
  const { t, href } = useI18n();
  return (
    <ul className="mt-4 grid gap-3 sm:grid-cols-2">
      {trackStats(catalog, progress).map((s) => (
        <li key={s.track}>
          <Link href={`${href('/learn')}#track-${s.track}`} className="card block p-4 hover:border-line-strong">
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-medium text-ink">{t.common.tracks[s.track]}</span>
              <span className="font-mono text-xs text-muted">{Math.round((s.lessonsDone / s.lessons) * 100)}%</span>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-3" role="progressbar" aria-valuenow={s.lessonsDone} aria-valuemin={0} aria-valuemax={s.lessons} aria-label={t.common.tracks[s.track]}>
              <div className="h-full rounded-full bg-accent" style={{ width: `${(s.lessonsDone / s.lessons) * 100}%` }} />
            </div>
            <div className="mt-2 flex flex-wrap gap-x-3 font-mono text-[11px] text-muted">
              <span>{t.common.lessonsOf(s.lessonsDone, s.lessons)}</span>
              <span>{t.profile.coursesDone(s.coursesDone, s.courses)}</span>
              {s.accuracy !== null && <span>{t.profile.quizAccuracy(s.accuracy)}</span>}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
