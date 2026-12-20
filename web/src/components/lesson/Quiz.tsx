'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { api, type Reward } from '@/lib/api';
import { errorText, useI18n } from '@/i18n/I18nProvider';
import { useCelebrate, useGuest, useProgress, useSignInHref } from '@/lib/hooks';
import { IconArrowLeft, IconArrowRight, IconCheck, IconReset, IconX } from '../Icons';

interface Check { correct: boolean; answer: number; explain: string | null }
interface QuizResponse extends Reward { score: number; total: number; results: Check[] }

/** A random display order of option indices (Fisher–Yates). */
function shuffled(len: number) {
  const a = Array.from({ length: len }, (_, i) => i);
  for (let i = len - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * The lesson quiz as a slider: intro → one question per slide → result.
 * Each pick is checked on the server straight away (POST …/check, no XP); the result slide submits all picks once,
 * which records the best score and gives first-attempt XP.
 * Options are shown in a shuffled order (after mount, so hydration stays stable, and again on retry); picks and
 * checks always use the original option indices, so the API knows nothing about the shuffle.
 *
 * Course mode (no lessonId): questions come from several lessons and carry their own lessonId and index. Each is
 * checked the same way, the score is counted here, and nothing is recorded (no XP); "New questions" asks the parent
 * for another set.
 */
export interface QuizQuestion { q: string; options: string[]; lessonId?: string; index?: number }

export function Quiz({ lessonId, questions, onNewSet }: { lessonId?: string; questions: QuizQuestion[]; onNewSet?: () => void }) {
  const { t } = useI18n();
  const courseMode = !lessonId;
  const n = questions.length;
  const empty = () => questions.map(() => -1);
  const [slide, setSlide] = useState(0); // 0 = intro, 1..n = questions, n + 1 = result
  const [picks, setPicks] = useState<number[]>(empty);
  const [checks, setChecks] = useState<(Check | null)[]>(() => questions.map(() => null));
  const [pending, setPending] = useState(false);
  const [final, setFinal] = useState<QuizResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const celebrate = useCelebrate();
  const progress = useProgress().data;
  const guest = useGuest();
  const signInHref = useSignInHref();
  const best = lessonId ? progress?.quizzes[lessonId] : undefined;
  const slides = useRef<(HTMLDivElement | null)[]>([]);
  // order[qi][pos] = original index of the option shown at position pos. Identity on the server render.
  const [order, setOrder] = useState<number[][]>(() => questions.map((q) => q.options.map((_, i) => i)));
  const reshuffle = () => setOrder(questions.map((q) => shuffled(q.options.length)));

  useEffect(() => {
    setOrder(questions.map((q) => shuffled(q.options.length)));
  }, [questions]);

  useEffect(() => {
    if (slide > 0) slides.current[slide]?.focus({ preventScroll: true });
  }, [slide]);

  async function pick(qi: number, oi: number) {
    if (checks[qi] || pending) return;
    setPicks((p) => p.map((v, i) => (i === qi ? oi : v)));
    setPending(true);
    setError(null);
    try {
      const q = questions[qi];
      const r = await api<Check>(`/quiz/${q.lessonId ?? lessonId}/check`, { body: { index: q.index ?? qi, answer: oi } });
      setChecks((c) => c.map((v, i) => (i === qi ? r : v)));
    } catch (e) {
      setPicks((p) => p.map((v, i) => (i === qi ? -1 : v)));
      setError(errorText(t, e));
    } finally {
      setPending(false);
    }
  }

  async function finish() {
    if (final) return setSlide(n + 1);
    // Course review quizzes and visitors score locally from the per-question checks; nothing is saved.
    if (courseMode || guest) {
      const results = checks.filter((c): c is Check => !!c);
      setFinal({ score: results.filter((c) => c.correct).length, total: n, results, xpGained: 0, newBadges: [] });
      return setSlide(n + 1);
    }
    setPending(true);
    setError(null);
    try {
      const res = await api<QuizResponse>(`/quiz/${lessonId}`, { body: { answers: picks } });
      setFinal(res);
      celebrate(res);
      setSlide(n + 1);
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setPending(false);
    }
  }

  function next() {
    if (slide === 0) return setSlide(1);
    const qi = slide - 1;
    if (qi >= n || !checks[qi]) return;
    if (qi < n - 1) setSlide(slide + 1);
    else finish();
  }

  function retry() {
    if (onNewSet) return onNewSet();
    setPicks(empty());
    setChecks(questions.map(() => null));
    setFinal(null);
    reshuffle();
    setSlide(1);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const qi = slide - 1;
    if (qi < 0 || qi >= n) return;
    const k = Number(e.key);
    if (k >= 1 && k <= questions[qi].options.length) { e.preventDefault(); pick(qi, order[qi][k - 1]); }
    else if (e.key === 'ArrowRight' || (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement))) { e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft' && slide > 1) { e.preventDefault(); setSlide(slide - 1); }
  }

  const all = [
    // Intro
    <div key="intro" className="flex min-h-64 flex-col items-start justify-center gap-4 p-6 sm:p-8">
      <div className="label">{courseMode ? t.quiz.courseTitle : t.quiz.title}</div>
      <h2 className="text-2xl font-semibold tracking-tight">{courseMode ? t.quiz.courseIntro(n) : t.quiz.intro(n)}</h2>
      {best && <p className="font-mono text-xs text-muted">{t.quiz.best(best.bestScore, best.total)}</p>}
      <button className="btn-primary mt-2 min-h-11 px-5" onClick={() => setSlide(1)}>{t.quiz.start}<IconArrowRight width={15} height={15} /></button>
      <p className="hidden font-mono text-[11px] text-faint sm:block">{t.quiz.keys}</p>
    </div>,
    // Questions
    ...questions.map((question, qi) => {
      const c = checks[qi];
      return (
        <div key={qi} className="p-6 outline-none sm:p-8" tabIndex={-1} ref={(el) => { slides.current[qi + 1] = el; }} onKeyDown={onKeyDown}>
          <div className="font-mono text-xs text-muted">{t.quiz.question(qi + 1, n)}</div>
          <h3 className="mt-2 text-lg leading-snug font-medium text-ink sm:text-xl">{question.q}</h3>
          <div className="mt-5 grid gap-2" role="group" aria-label={question.q}>
            {order[qi].map((oi, pos) => {
              const opt = question.options[oi];
              const picked = picks[qi] === oi;
              const right = c && c.answer === oi;
              const wrong = c && picked && !c.correct;
              const tone = right ? `border-accent bg-accent/10 text-ink ${picked ? 'rm-pop' : ''}`
                : wrong ? 'rm-shake border-danger bg-danger/10 text-ink'
                : picked ? 'border-line-strong bg-surface-3 text-ink'
                : c ? 'border-line text-muted' : 'border-line text-ink-2 hover:border-line-strong hover:bg-surface-2';
              return (
                <button key={oi} disabled={!!c || pending} onClick={() => pick(qi, oi)} aria-pressed={picked}
                  className={`flex min-h-12 items-center gap-3 rounded-xl border px-4 py-2.5 text-left text-sm transition-colors disabled:cursor-default ${tone}`}>
                  <span className={`grid size-6 shrink-0 place-items-center rounded-md border font-mono text-[11px] ${right ? 'border-accent text-accent' : wrong ? 'border-danger text-danger' : 'border-line-strong text-faint'}`}>
                    {right ? <IconCheck width={13} height={13} /> : wrong ? <IconX width={13} height={13} /> : pos + 1}
                  </span>
                  <span className="flex-1">{opt}</span>
                </button>
              );
            })}
          </div>
          {c?.explain && <p className="rm-fade-in mt-4 rounded-lg bg-surface-2 px-4 py-3 text-sm text-ink-2">{c.explain}</p>}
          <div className="mt-6 flex items-center justify-between gap-3">
            <button className="btn-ghost min-h-10" disabled={qi === 0} onClick={() => setSlide(slide - 1)}><IconArrowLeft width={15} height={15} />{t.quiz.back}</button>
            {c && (
              <button className="rm-fade-in btn-primary min-h-10 px-4" disabled={pending} onClick={next}>
                {qi === n - 1 ? (pending ? t.quiz.checking : t.quiz.finish) : t.quiz.next}<IconArrowRight width={15} height={15} />
              </button>
            )}
          </div>
        </div>
      );
    }),
    // Result
    <div key="result" className="flex min-h-64 flex-col items-center justify-center gap-5 p-6 text-center outline-none sm:p-8" tabIndex={-1} ref={(el) => { slides.current[n + 1] = el; }}>
      {final && <ScoreRing score={final.score} total={final.total} active={slide === n + 1} />}
      {final && (
        <p className="font-mono text-sm text-muted">{t.quiz.correct}{final.xpGained ? <span className="text-accent"> · +{final.xpGained} xp</span> : null}</p>
      )}
      <div className="flex flex-wrap justify-center gap-1.5">
        {checks.map((c, i) => (
          <button key={i} onClick={() => setSlide(i + 1)} aria-label={t.quiz.question(i + 1, n)}
            className={`grid size-8 place-items-center rounded-lg border ${c?.correct ? 'border-accent/50 text-accent' : 'border-danger/50 text-danger'} hover:bg-surface-2`}>
            {c?.correct ? <IconCheck width={14} height={14} /> : <IconX width={14} height={14} />}
          </button>
        ))}
      </div>
      {guest && !courseMode && <Link href={signInHref} className="text-sm text-accent underline underline-offset-4 hover:no-underline">{t.guest.quiz}</Link>}
      <button className="btn-ghost min-h-10" onClick={retry}><IconReset width={15} height={15} />{onNewSet ? t.quiz.newSet : t.quiz.retry}</button>
    </div>,
  ];

  return (
    <section className="card overflow-hidden" aria-label={t.quiz.title}>
      {slide > 0 && (
        <div className="flex items-center gap-1.5 px-6 pt-5 sm:px-8" aria-hidden>
          {checks.map((c, i) => (
            <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${c ? (c.correct ? 'bg-accent' : 'bg-danger') : i === slide - 1 ? 'bg-line-strong' : 'bg-surface-3'}`} />
          ))}
        </div>
      )}
      <div className="overflow-hidden">
        <div className="flex items-start transition-transform duration-300 ease-out motion-reduce:transition-none" style={{ transform: `translateX(-${slide * 100}%)` }}>
          {all.map((s, i) => <div key={i} className="w-full shrink-0" inert={i !== slide}>{s}</div>)}
        </div>
      </div>
      {error && <p role="alert" className="px-6 pb-5 text-sm text-danger sm:px-8">{error}</p>}
    </section>
  );
}

/** Animated result: the ring fills and the number counts up (instant with reduced motion). */
function ScoreRing({ score, total, active }: { score: number; total: number; active: boolean }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!active) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return setShown(score);
    let frame = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / 700);
      setShown(Math.round(score * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, score]);
  const r = 44, c = 2 * Math.PI * r;
  const perfect = score === total;
  return (
    <div className="relative size-32">
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden>
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="7" className="stroke-surface-3" />
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="7" strokeLinecap="round" className={perfect ? 'stroke-accent' : 'stroke-info'}
          strokeDasharray={c} strokeDashoffset={c * (1 - shown / Math.max(total, 1))} />
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <span className="font-mono text-3xl font-semibold" aria-live="polite">{shown}<span className="text-lg text-muted">/{total}</span></span>
      </div>
    </div>
  );
}
