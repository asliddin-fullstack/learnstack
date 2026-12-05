'use client';
import { useState } from 'react';
import { api, type Reward } from '@/lib/api';
import { errorText, useI18n } from '@/i18n/I18nProvider';
import { useCelebrate, useProgress } from '@/lib/hooks';
import { IconCheck, IconX } from '../Icons';

interface Result { correct: boolean; answer: number; explain: string | null }
interface QuizResponse extends Reward { score: number; total: number; results: Result[] }

export function Quiz({ lessonId, questions }: { lessonId: string; questions: { q: string; options: string[] }[] }) {
  const { t } = useI18n();
  const [answers, setAnswers] = useState<number[]>(() => questions.map(() => -1));
  const [result, setResult] = useState<QuizResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const celebrate = useCelebrate();
  const best = useProgress().data?.quizzes[lessonId];

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const res = await api<QuizResponse>(`/quiz/${lessonId}`, { body: { answers } });
      setResult(res);
      celebrate(res);
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  }

  function retry() {
    setAnswers(questions.map(() => -1));
    setResult(null);
  }

  return (
    <section className="card p-4 sm:p-6" aria-labelledby="quiz-title">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="quiz-title" className="label">{t.quiz.title}</h2>
        {best && !result && <span className="font-mono text-xs text-muted">{t.quiz.best(best.bestScore, best.total)}</span>}
      </div>
      <ol className="mt-4 space-y-7">
        {questions.map((question, qi) => {
          const r = result?.results[qi];
          return (
            <li key={qi}>
              <fieldset>
                <legend className="font-medium text-ink"><span className="mr-2 font-mono text-xs text-faint">{String(qi + 1).padStart(2, '0')}</span>{question.q}</legend>
                <div className="mt-3 grid gap-2">
                  {question.options.map((opt, oi) => {
                    const chosen = answers[qi] === oi;
                    const isAnswer = r && r.answer === oi;
                    const wrongPick = r && chosen && !r.correct;
                    return (
                      <label key={oi}
                        className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border px-4 py-2.5 text-sm transition-colors ${
                          isAnswer ? 'border-accent/60 bg-accent/[0.07] text-ink'
                          : wrongPick ? 'border-danger/50 bg-danger/[0.06] text-ink'
                          : chosen ? 'border-line-strong bg-surface-3 text-ink'
                          : 'border-line text-ink-2 hover:border-line-strong'} ${r ? 'cursor-default' : ''}`}>
                        <input type="radio" name={`q${qi}`} className="mt-1 accent-[var(--color-accent)]" disabled={!!r}
                          checked={chosen} onChange={() => setAnswers((a) => a.map((v, i) => (i === qi ? oi : v)))} />
                        <span className="flex-1">{opt}</span>
                        {isAnswer && <IconCheck width={16} height={16} className="mt-0.5 text-accent" />}
                        {wrongPick && <IconX width={16} height={16} className="mt-0.5 text-danger" />}
                      </label>
                    );
                  })}
                </div>
                {r?.explain && <p className="mt-2 text-sm text-muted">{r.explain}</p>}
              </fieldset>
            </li>
          );
        })}
      </ol>
      <div className="mt-6 flex items-center justify-between gap-3">
        {result ? (
          <>
            <span className="font-mono text-sm">
              <span className={result.score === result.total ? 'text-accent' : 'text-ink'}>{result.score}/{result.total}</span>
              <span className="text-muted"> {t.quiz.correct}{result.xpGained ? ` · +${result.xpGained} xp` : ''}</span>
            </span>
            <button className="btn-ghost" onClick={retry}>{t.quiz.retry}</button>
          </>
        ) : (
          <>
            <span className="text-xs text-muted">{t.quiz.answered(answers.filter((a) => a >= 0).length, questions.length)}</span>
            <button className="btn-primary" disabled={busy || answers.some((a) => a < 0)} onClick={submit}>{busy ? t.quiz.checking : t.quiz.check}</button>
          </>
        )}
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
    </section>
  );
}
