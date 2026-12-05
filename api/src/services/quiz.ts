import type { Lesson } from '@learnstack/content';

export function scoreQuiz(lesson: Lesson, answers: number[]) {
  const results = lesson.quiz.map((q, i) => ({
    correct: answers[i] === q.answer,
    answer: q.answer,
    explain: q.explain ?? null,
  }));
  return { score: results.filter((r) => r.correct).length, total: results.length, results };
}
