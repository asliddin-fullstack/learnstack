import { applyTranslation, loadAllLessons, loadCatalog } from '@learnstack/content';
import { describe, expect, it } from 'vitest';
import { getLesson } from '../src/lib/content.js';

describe('lesson translations', () => {
  const base = getLesson('css/box-model')!;

  it('replaces text but never answers, code or tests', () => {
    const t = applyTranslation(base, {
      title: 'Блочная модель',
      quiz: [{ q: 'Вопрос?', options: base.quiz[0].options.map((_, i) => `вариант ${i}`), explain: 'Потому что', answer: 99 }],
      tasks: [{ title: 'Задание', prompt: 'Сделайте', tests: ['проверка'], css: 'body{}' }],
      cards: [{ q: 'В?', a: 'О.' }],
    }, 'тело');
    expect(t.title).toBe('Блочная модель');
    expect(t.body).toBe('тело');
    expect(t.quiz[0].q).toBe('Вопрос?');
    expect(t.quiz[0].answer).toBe(base.quiz[0].answer);
    expect(t.tasks[0].css).toBe(base.tasks[0].css);
    expect(t.tasks[0].tests[0].code).toBe(base.tasks[0].tests[0].code);
    expect(t.tasks[0].tests[0].name).toBe('проверка');
    expect(t.cards[0]).toMatchObject({ id: base.cards[0].id, q: 'В?', a: 'О.' });
    // Untranslated items fall back to English.
    expect(t.quiz[1].q).toBe(base.quiz[1].q);
  });

  it('keeps English options when a translation has the wrong number of them', () => {
    const t = applyTranslation(base, { quiz: [{ options: ['only one'] }] }, '');
    expect(t.quiz[0].options).toEqual(base.quiz[0].options);
  });

  it('falls back to English for lessons without a translation file and localizes course titles', () => {
    // Every lesson is translated now, so check the fallback through an empty translation.
    const empty = applyTranslation(base, {}, base.body);
    expect(empty.title).toBe(base.title);
    expect(empty.quiz[0].q).toBe(base.quiz[0].q);
    // translated lessons keep the English answer key
    const ruBox = loadAllLessons('ru').get('css/box-model')!;
    expect(ruBox.translated).toBe(true);
    expect(ruBox.quiz.map((q) => q.answer)).toEqual(base.quiz.map((q) => q.answer));
    expect(loadCatalog('ru').find((c) => c.slug === 'deploy')!.title).toBe('Деплой и хостинг');
    expect(loadCatalog('xx')).toBe(loadCatalog('en'));
  });
});
