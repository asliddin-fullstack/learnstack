'use client';
import { useEffect, useState } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { LogoMark } from '../Logo';

const DONE_KEY = 'rm:tour-done';

/** First-visit introduction; reopened from Settings → "Show the intro again". */
export function Tour() {
  const { t } = useI18n();
  const [step, setStep] = useState<number | null>(null);

  useEffect(() => {
    if (!localStorage.getItem(DONE_KEY)) setStep(0);
    const reopen = () => setStep(0);
    window.addEventListener('rm:tour', reopen);
    return () => window.removeEventListener('rm:tour', reopen);
  }, []);

  useEffect(() => {
    if (step === null) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step]);

  function close() {
    localStorage.setItem(DONE_KEY, '1');
    setStep(null);
  }

  if (step === null) return null;
  const steps = t.tour.steps;
  const last = step === steps.length - 1;
  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-black/50 backdrop-blur-sm sm:place-items-center sm:p-4">
      <div role="dialog" aria-modal aria-labelledby="tour-title" className="card w-full max-w-md rounded-b-none border-line-strong p-6 shadow-2xl shadow-black/40 sm:rounded-xl">
        <div className="flex items-center justify-between">
          <LogoMark size={28} />
          <span className="font-mono text-xs text-muted">{step + 1} / {steps.length}</span>
        </div>
        <h2 id="tour-title" className="mt-5 text-xl font-semibold tracking-tight">{steps[step].title}</h2>
        <p className="mt-2 leading-relaxed text-ink-2">{steps[step].body}</p>
        <div className="mt-5 flex gap-1.5" aria-hidden>
          {steps.map((_, i) => <span key={i} className={`h-1 flex-1 rounded-full ${i <= step ? 'bg-accent' : 'bg-surface-3'}`} />)}
        </div>
        <div className="mt-6 flex items-center justify-between gap-3">
          <button className="min-h-11 text-sm text-muted hover:text-ink" onClick={close}>{t.tour.skip}</button>
          <div className="flex gap-2">
            {step > 0 && <button className="btn-ghost min-h-11" onClick={() => setStep(step - 1)}>{t.tour.back}</button>}
            <button className="btn-primary min-h-11" onClick={() => (last ? close() : setStep(step + 1))} autoFocus>
              {last ? t.tour.finish : t.tour.next}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
