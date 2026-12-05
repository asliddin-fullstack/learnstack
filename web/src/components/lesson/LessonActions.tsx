'use client';
import Link from 'next/link';
import { useState } from 'react';
import { api, type Reward } from '@/lib/api';
import { useCelebrate, useProgress } from '@/lib/hooks';
import { IconArrowLeft, IconArrowRight, IconCheck } from '../Icons';

type NavLink = { href: string; title: string } | null;

export function LessonActions({ lessonId, xp, prev, next }: { lessonId: string; xp: number; prev: NavLink; next: NavLink }) {
  const progress = useProgress();
  const celebrate = useCelebrate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const done = progress.data?.lessons.includes(lessonId);

  async function complete() {
    setBusy(true);
    setError(null);
    try {
      celebrate(await api<Reward>(`/progress/${lessonId}/complete`, { body: {} }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="border-t border-line pt-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {done ? (
          <span className="flex items-center gap-2 font-mono text-sm text-accent"><IconCheck width={16} height={16} />Lesson complete</span>
        ) : (
          <button className="btn-primary" onClick={complete} disabled={busy || progress.isLoading}>
            {busy ? 'Saving…' : <>Mark as complete <span className="font-mono opacity-70">+{xp} xp</span></>}
          </button>
        )}
        {done && next && <Link href={next.href} className="btn-primary">Next lesson<IconArrowRight width={16} height={16} /></Link>}
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      <nav className="mt-8 grid gap-3 sm:grid-cols-2" aria-label="Lesson navigation">
        {prev ? (
          <Link href={prev.href} className="card group p-4 hover:border-line-strong">
            <div className="label flex items-center gap-1"><IconArrowLeft width={12} height={12} />Previous</div>
            <div className="mt-1 text-sm text-ink-2 group-hover:text-ink">{prev.title}</div>
          </Link>
        ) : <span />}
        {next && (
          <Link href={next.href} className="card group p-4 text-right hover:border-line-strong">
            <div className="label flex items-center justify-end gap-1">Next<IconArrowRight width={12} height={12} /></div>
            <div className="mt-1 text-sm text-ink-2 group-hover:text-ink">{next.title}</div>
          </Link>
        )}
      </nav>
    </div>
  );
}
