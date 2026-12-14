'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { useProgress } from '@/lib/hooks';
import { Quiz, type QuizQuestion } from '../lesson/Quiz';

const SET_SIZE = 10;

/** Up to `size` random questions from the pool (Fisher–Yates on a copy). */
export function sample<T>(pool: T[], size: number): T[] {
  const a = [...pool];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, size);
}

/**
 * End-of-course review: a random set of questions from every lesson of the course, unlocked once all its lessons are
 * done. The set is drawn after mount (so the server render stays stable) and redrawn by "New questions".
 */
export function CourseQuiz({ courseSlug, lessonIds, pool }: { courseSlug: string; lessonIds: string[]; pool: QuizQuestion[] }) {
  const { t, href } = useI18n();
  const progress = useProgress();
  const [set, setSet] = useState<QuizQuestion[] | null>(null);
  const [round, setRound] = useState(0);
  useEffect(() => setSet(sample(pool, SET_SIZE)), [pool]);

  if (!progress.data || !set) return <div className="card h-64 animate-pulse" />;
  const done = new Set(progress.data.lessons);
  const count = lessonIds.filter((id) => done.has(id)).length;
  if (count < lessonIds.length) {
    return (
      <div className="card flex min-h-48 flex-col items-start justify-center gap-4 p-6 sm:p-8">
        <p className="text-ink-2">{t.quiz.locked(count, lessonIds.length)}</p>
        <Link href={href(`/learn/${courseSlug}`)} className="btn-ghost min-h-10">← {t.quiz.back}</Link>
      </div>
    );
  }
  return (
    <Quiz key={round} questions={set} onNewSet={() => { setSet(sample(pool, SET_SIZE)); setRound((r) => r + 1); }} />
  );
}
