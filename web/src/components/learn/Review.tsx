'use client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, type Reward } from '@/lib/api';
import { errorText, useI18n } from '@/i18n/I18nProvider';
import { useCelebrate } from '@/lib/hooks';
import { useSwipe } from '@/lib/useSwipe';
import { FlipCard } from '../FlipCard';

interface DueCard { id: string; q: string; a: string; lessonId: string; lessonTitle: string; fromQuiz?: boolean }

const GRADES = [
  { grade: 1, name: 'again', key: '1' },
  { grade: 3, name: 'hard', key: '2' },
  { grade: 4, name: 'good', key: '3' },
  { grade: 5, name: 'easy', key: '4' },
] as const;

export function Review() {
  const { t, href, locale } = useI18n();
  const qc = useQueryClient();
  const celebrate = useCelebrate();
  // Snapshot of the due queue for this session; refreshed only when it runs out.
  const due = useQuery({ queryKey: ['cards-due', locale], queryFn: () => api<{ cards: DueCard[] }>('/cards/due?limit=30').then((r) => r.cards), staleTime: Infinity });
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [reviewed, setReviewed] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [leaving, setLeaving] = useState<'left' | 'right' | null>(null);

  const cards = due.data ?? [];
  const card = cards[index];

  const inFlight = useRef(false);
  const grade = useCallback(async (g: number) => {
    if (!card || inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError(null);
    try {
      const reward = await api<Reward>('/cards/review', { body: { cardId: card.id, grade: g } });
      celebrate({ ...reward, xpGained: 0 }); // per-card XP is tiny; skip the toast, keep badge toasts
      // Fly the card off (left = Again, right = the rest), then bring in the next one.
      setLeaving(g === 1 ? 'left' : 'right');
      await new Promise((r) => setTimeout(r, 230));
      setLeaving(null);
      setReviewed((n) => n + 1);
      setRevealed(false);
      setIndex((i) => i + 1);
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }, [card, celebrate, t]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLElement && ['INPUT', 'TEXTAREA', 'BUTTON'].includes(e.target.tagName) && (e.key === ' ' || e.key === 'Enter')) return; // the focused button handles it
      if (!revealed && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); setRevealed(true); }
      else if (revealed) {
        const match = GRADES.find((g) => g.key === e.key);
        if (match) grade(match.grade);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [revealed, grade]);

  // Touch: swipe a flipped card left for Again, right for Good.
  const swipe = useSwipe(() => grade(1), () => grade(4), revealed && !busy);

  if (due.isLoading) return (
    <div className="page-narrow" aria-busy="true">
      <div className="flex justify-between"><div className="h-4 w-16 animate-pulse rounded bg-surface" /><div className="h-4 w-10 animate-pulse rounded bg-surface" /></div>
      <div className="mt-2 h-1 rounded-full bg-surface-3" />
      <div className="mt-6 h-64 animate-pulse rounded-xl bg-surface sm:mt-8" />
      <div className="mt-9 h-12 animate-pulse rounded-lg bg-surface" />
    </div>
  );

  if (!card) {
    return (
      <div className="page-narrow text-center">
        <div className="label mt-6">{t.review.label}</div>
        <h1 className="page-title mt-3">{reviewed ? t.review.done(reviewed) : t.review.nothing}</h1>
        <p className="mt-2 text-muted">{reviewed ? t.review.doneHint : t.review.emptyHint}</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href={href('/learn')} className="btn-ghost">{t.common.backToDashboard}</Link>
          {reviewed > 0 && (
            <button className="btn-primary" onClick={() => { setIndex(0); setReviewed(0); qc.invalidateQueries({ queryKey: ['cards-due'] }); }}>{t.review.again}</button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="page-narrow">
      <h1 className="sr-only">{t.review.label}</h1>
      <div className="flex items-center justify-between font-mono text-xs text-muted">
        <span>{t.review.label.toLowerCase()}</span>
        <span>{index + 1} / {cards.length}</span>
      </div>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-3">
        <div className="h-full bg-accent transition-[width]" style={{ width: `${(index / cards.length) * 100}%` }} />
      </div>

      <div className="mt-6 touch-pan-y sm:mt-8" aria-live="polite" {...swipe.handlers}>
        <FlipCard key={card.id} className={leaving === 'left' ? 'rm-out-left' : leaving === 'right' ? 'rm-out-right' : 'rm-fade-in'}
          flipped={revealed} onFlip={() => { if (!swipe.swiped()) setRevealed((r) => !r); }} front={card.q} back={card.a} />
      </div>
      <Link href={href(`/learn/${card.lessonId}`)} className="mt-3 inline-block font-mono text-xs text-muted hover:text-ink">{card.lessonTitle}{card.fromQuiz && <span className="text-amber"> · {t.review.fromQuiz}</span>}</Link>

      <div className="mt-6">
        {revealed ? (
          <div className="rm-fade-in grid grid-cols-2 gap-2 sm:grid-cols-4">
            {GRADES.map((g) => (
              <button key={g.grade} disabled={busy} onClick={() => grade(g.grade)}
                className={`btn min-h-14 flex-col gap-0.5 border py-3 ${g.grade === 1 ? 'border-danger/40 text-danger hover:bg-danger/10' : 'border-line-strong text-ink hover:bg-surface-2'}`}>
                <span>{t.review.grades[g.name]}</span><span className="font-mono text-[10px] text-muted">{g.key} · {t.review.hints[g.name]}</span>
              </button>
            ))}
          </div>
        ) : (
          <button className="btn-primary min-h-12 w-full py-3" onClick={() => setRevealed(true)}>{t.review.show} <span className="hidden font-mono text-xs opacity-60 sm:inline">{t.review.space}</span></button>
        )}
        {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      </div>
    </div>
  );
}
