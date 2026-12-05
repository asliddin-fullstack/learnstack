'use client';
import Link from 'next/link';
import type { CatalogSummary } from '@/lib/content';
import { useProgress } from '@/lib/hooks';
import { IconCheck } from '../Icons';

export function CourseLessons({ lessons }: { lessons: CatalogSummary[number]['lessons'] }) {
  const done = new Set(useProgress().data?.lessons ?? []);
  const nextId = lessons.find((l) => !done.has(l.id))?.id;
  return (
    <ol className="card divide-y divide-line">
      {lessons.map((l) => {
        const isDone = done.has(l.id);
        return (
          <li key={l.id}>
            <Link href={`/learn/${l.id}`} className="group flex items-center gap-4 px-5 py-4 hover:bg-surface-2">
              <span className={`grid size-7 shrink-0 place-items-center rounded-full border font-mono text-[10px] ${isDone ? 'border-accent/50 bg-accent/10 text-accent' : l.id === nextId ? 'border-accent/60 text-accent' : 'border-line-strong text-muted'}`}>
                {isDone ? <IconCheck width={13} height={13} /> : l.n.split('.')[1]}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-ink group-hover:text-white">{l.title}</span>
                <span className="font-mono text-[11px] text-muted">
                  {l.n} · {l.minutes} min{l.kind === 'practice' ? ' · practice' : ''}{l.stub ? ' · outline' : ''}
                </span>
              </span>
              {l.id === nextId && <span className="font-mono text-[10px] text-accent uppercase">up next</span>}
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
