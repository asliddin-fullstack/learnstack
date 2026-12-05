'use client';
import Link from 'next/link';
import { useI18n } from '@/i18n/I18nProvider';
import type { CatalogSummary } from '@/lib/content';
import { useProgress } from '@/lib/hooks';
import { IconCheck } from '../Icons';

export function CourseLessons({ lessons, currentId, compact = false, onNavigate }: {
  lessons: CatalogSummary[number]['lessons'];
  currentId?: string;
  compact?: boolean;
  onNavigate?: () => void;
}) {
  const { t, href } = useI18n();
  const done = new Set(useProgress().data?.lessons ?? []);
  const nextId = lessons.find((l) => !done.has(l.id))?.id;
  const count = lessons.filter((l) => done.has(l.id)).length;
  return (
    <div>
      <div className="mb-3 flex items-center gap-3">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-3" role="progressbar" aria-valuenow={count} aria-valuemin={0} aria-valuemax={lessons.length}>
          <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${(count / lessons.length) * 100}%` }} />
        </div>
        <span className="shrink-0 font-mono text-[11px] text-muted">{t.course.progress(count, lessons.length)}</span>
      </div>
      <ol className={compact ? 'space-y-0.5' : 'card divide-y divide-line'}>
        {lessons.map((l) => {
          const isDone = done.has(l.id);
          const current = l.id === currentId;
          return (
            <li key={l.id}>
              <Link href={href(`/learn/${l.id}`)} onClick={onNavigate} aria-current={current ? 'page' : undefined}
                className={`group flex items-center gap-3 ${compact ? `rounded-lg px-2.5 py-2 ${current ? 'bg-surface-3' : 'hover:bg-surface-2'}` : 'gap-4 px-5 py-4 hover:bg-surface-2'}`}>
                <span className={`grid shrink-0 place-items-center font-mono ${compact ? `w-5 text-[11px] ${isDone || current || l.id === nextId ? 'text-accent' : 'text-faint'}` : `size-7 rounded-full border text-[10px] ${isDone ? 'border-accent/50 bg-accent/10 text-accent' : l.id === nextId ? 'border-accent/60 text-accent' : 'border-line-strong text-muted'}`}`}>
                  {isDone ? <IconCheck width={12} height={12} /> : l.n.split('.')[1]}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block ${compact ? 'text-[13px] leading-snug' : 'truncate'} ${current ? 'text-ink' : 'text-ink-2 group-hover:text-ink'}`}>{l.title}</span>
                  {!compact && (
                    <span className="font-mono text-[11px] text-muted">
                      {l.n} · {t.common.min(l.minutes)}{l.kind === 'practice' ? ` · ${t.common.practice}` : ''}{l.stub ? ` · ${t.common.outline}` : ''}
                    </span>
                  )}
                </span>
                {!compact && l.id === nextId && <span className="font-mono text-[10px] text-accent uppercase">{t.course.upNext}</span>}
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
