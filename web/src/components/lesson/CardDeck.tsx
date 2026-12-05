'use client';
import { useState } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { useSwipe } from '@/lib/useSwipe';
import { FlipCard } from '../FlipCard';
import { IconArrowLeft, IconArrowRight } from '../Icons';

/** A lesson's flashcards as a deck: one flip card on top, the rest peeking behind. Arrows, ←/→ keys and swipe move. */
export function CardDeck({ cards }: { cards: { id: string; q: string; a: string }[] }) {
  const { t } = useI18n();
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const go = (d: number) => { setIndex((i) => (i + d + cards.length) % cards.length); setFlipped(false); };
  const swipe = useSwipe(() => go(1), () => go(-1), cards.length > 1);
  const card = cards[index];
  const behind = Math.min(cards.length - 1, 2);

  return (
    <div onKeyDown={(e) => { if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); }}>
      <div className="relative isolate touch-pan-y" {...swipe.handlers}>
        {Array.from({ length: behind }, (_, i) => (
          <div key={i} aria-hidden className="card absolute inset-0 bg-surface"
            style={{ transform: `translateY(${(i + 1) * 8}px) scale(${1 - (i + 1) * 0.035}) rotate(${i % 2 ? -1.2 : 1.2}deg)`, opacity: 0.6 - i * 0.25, zIndex: -1 - i }} />
        ))}
        <FlipCard key={card.id} className="rm-fade-in" flipped={flipped} onFlip={() => { if (!swipe.swiped()) setFlipped((f) => !f); }}
          front={card.q} back={card.a} />
      </div>
      {cards.length > 1 && (
        <div className="mt-6 flex items-center justify-center gap-4">
          <button onClick={() => go(-1)} aria-label={t.cards.prev} className="grid size-10 place-items-center rounded-full border border-line-strong text-muted hover:text-ink"><IconArrowLeft width={16} height={16} /></button>
          <span className="font-mono text-xs text-muted" aria-live="polite">{index + 1} / {cards.length}</span>
          <button onClick={() => go(1)} aria-label={t.cards.next} className="grid size-10 place-items-center rounded-full border border-line-strong text-muted hover:text-ink"><IconArrowRight width={16} height={16} /></button>
        </div>
      )}
    </div>
  );
}
