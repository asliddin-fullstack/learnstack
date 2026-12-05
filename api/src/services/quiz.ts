import type { Lesson } from '@learnstack/content';

export function scoreQuiz(lesson: Lesson, answers: number[]) {
  const results = lesson.quiz.map((q, i) => ({
    correct: answers[i] === q.answer,
    answer: q.answer,
    explain: q.explain ?? null,
  }));
  return { score: results.filter((r) => r.correct).length, total: results.length, results };
}

/** One question, for instant feedback while the learner goes through the quiz. Null when the index is out of range. */
export function checkQuestion(lesson: Lesson, index: number, answer: number) {
  const q = lesson.quiz[index];
  if (!q) return null;
  return { correct: answer === q.answer, answer: q.answer, explain: q.explain ?? null };
}
