'use client';
import type { ReactNode } from 'react';
import { useI18n } from '@/i18n/I18nProvider';

/** A two-sided card: question on the front, answer on the back. Flips in 3D (cross-fades with reduced motion). */
export function FlipCard({ front, back, flipped, onFlip, meta, className = '' }: {
  front: ReactNode; back: ReactNode; flipped: boolean; onFlip: () => void; meta?: ReactNode; className?: string;
}) {
  const { t } = useI18n();
  const face = 'rm-face card flex min-h-56 flex-col p-6 sm:min-h-64 sm:p-8';
  return (
    <div className={`rm-flip-scene ${className}`}>
      <button type="button" aria-pressed={flipped} onClick={onFlip} className="rm-flip-card w-full cursor-pointer text-left">
        <div className={`rm-front ${face} border-accent/25`} aria-hidden={flipped}>
          <div className="flex items-center justify-between gap-3 font-mono text-[11px] text-muted">
            <span className="text-accent">{t.cards.question}</span>{meta}
          </div>
          <div className="flex flex-1 items-center py-6 text-xl leading-relaxed font-medium text-ink sm:text-2xl">{front}</div>
          <div className="font-mono text-[11px] text-faint">{t.cards.flip}</div>
        </div>
        <div className={`rm-back ${face} bg-surface-2`} aria-hidden={!flipped}>
          <div className="flex items-center justify-between gap-3 font-mono text-[11px] text-muted">
            <span className="text-info">{t.cards.answer}</span>{meta}
          </div>
          <div className="flex flex-1 items-center py-6 text-lg leading-relaxed text-ink-2">{back}</div>
        </div>
      </button>
    </div>
  );
}
