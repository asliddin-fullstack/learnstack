// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { Quiz } from '@/components/lesson/Quiz';

// The answer key lives only here, standing in for the API: option 2 is right in every question.
const RIGHT = 2;
const api = vi.hoisted(() => vi.fn());
const celebrate = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api', () => ({ api }));
const session = vi.hoisted(() => ({ guest: false }));
vi.mock('@/lib/hooks', () => ({
  useCelebrate: () => celebrate,
  useProgress: () => ({ data: { lessons: [], tasks: [], quizzes: {} } }),
  useGuest: () => session.guest,
  useSignInHref: () => '/login?next=%2Flearn%2Fcss%2Fbox-model',
}));

const questions = [
  { q: 'First question?', options: ['a0', 'a1', 'a2', 'a3'] },
  { q: 'Second question?', options: ['b0', 'b1', 'b2', 'b3'] },
];

/** The slide that holds a question (every slide stays in the DOM; off-screen ones are inert). */
const slide = (q: string) => screen.getByText(q).closest('[tabindex]') as HTMLElement;
/** Option buttons of a question, in display order. */
const optionButtons = (q: string) => within(within(slide(q)).getByRole('group')).getAllByRole('button');
const optionText = (b: HTMLElement) => b.textContent!.replace(/^\d/, '');

function setup(props: Partial<Parameters<typeof Quiz>[0]> = { lessonId: 'css/box-model' }) {
  return render(<I18nProvider locale="en"><Quiz questions={questions} {...props} /></I18nProvider>);
}

beforeEach(() => {
  session.guest = false;
  api.mockReset();
  celebrate.mockReset();
  api.mockImplementation(async (path: string, init: { body: { index?: number; answer?: number; answers?: number[] } }) => {
    if (path.endsWith('/check')) return { correct: init.body.answer === RIGHT, answer: RIGHT, explain: `why ${init.body.index}` };
    const answers = init.body.answers!;
    const results = answers.map((a) => ({ correct: a === RIGHT, answer: RIGHT, explain: null }));
    return { score: results.filter((r) => r.correct).length, total: answers.length, results, xpGained: 5, newBadges: [] };
  });
});
afterEach(cleanup);

describe('Quiz', () => {
  it('goes intro → pick → feedback → next → result, and submits once with original option indices', async () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: /start/i }));

    // Pick the right option by its text, wherever the shuffle put it.
    await act(async () => fireEvent.click(within(slide('First question?')).getByRole('button', { name: /a2/ })));
    expect(api).toHaveBeenCalledWith('/quiz/css/box-model/check', { body: { index: 0, answer: RIGHT } });
    expect(within(slide('First question?')).getByText('why 0')).toBeTruthy();
    // Options lock once checked.
    expect(within(slide('First question?')).getByRole('button', { name: /a0/ }).hasAttribute('disabled')).toBe(true);

    fireEvent.click(within(slide('First question?')).getByRole('button', { name: /next/i }));
    await act(async () => fireEvent.click(within(slide('Second question?')).getByRole('button', { name: /b0/ })));
    expect(within(slide('Second question?')).getByText('why 1')).toBeTruthy();

    await act(async () => fireEvent.click(within(slide('Second question?')).getByRole('button', { name: /see result/i })));
    expect(api).toHaveBeenLastCalledWith('/quiz/css/box-model', { body: { answers: [RIGHT, 0] } });
    expect(celebrate).toHaveBeenCalledOnce();
    expect(screen.getByText('/2')).toBeTruthy(); // score ring
  });

  it('maps number keys through the shuffled order', async () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: /start/i }));
    const first = slide('First question?');
    // Whatever text is shown in position 1 is the option key "1" must pick.
    const shownFirst = optionText(optionButtons('First question?')[0]);
    await act(async () => fireEvent.keyDown(first, { key: '1' }));
    expect(api).toHaveBeenCalledWith('/quiz/css/box-model/check', { body: { index: 0, answer: questions[0].options.indexOf(shownFirst) } });
    // Enter moves on once answered; key 4 then answers the second question.
    fireEvent.keyDown(first, { key: 'Enter' });
    await act(async () => fireEvent.keyDown(slide('Second question?'), { key: '4' }));
    expect(api).toHaveBeenCalledTimes(2);
  });

  it('shows every option exactly once after shuffling', () => {
    setup();
    for (const q of questions) {
      expect(optionButtons(q.q).map(optionText).sort()).toEqual([...q.options].sort());
    }
  });

  it('course mode checks each question against its own lesson and records nothing', async () => {
    const onNewSet = vi.fn();
    render(
      <I18nProvider locale="en">
        <Quiz questions={questions.map((q, i) => ({ ...q, lessonId: `c/lesson-${i}`, index: 7 + i }))} onNewSet={onNewSet} />
      </I18nProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: /start/i }));
    await act(async () => fireEvent.click(within(slide('First question?')).getByRole('button', { name: /a2/ })));
    expect(api).toHaveBeenCalledWith('/quiz/c/lesson-0/check', { body: { index: 7, answer: RIGHT } });
    fireEvent.click(within(slide('First question?')).getByRole('button', { name: /next/i }));
    await act(async () => fireEvent.click(within(slide('Second question?')).getByRole('button', { name: /b2/ })));
    expect(api).toHaveBeenLastCalledWith('/quiz/c/lesson-1/check', { body: { index: 8, answer: RIGHT } });
    await act(async () => fireEvent.click(within(slide('Second question?')).getByRole('button', { name: /see result/i })));
    expect(api).toHaveBeenCalledTimes(2); // no submit call
    expect(celebrate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /new questions/i }));
    expect(onNewSet).toHaveBeenCalledOnce();
  });

  it('lets a visitor take the quiz with feedback, saves nothing, and offers sign-in', async () => {
    session.guest = true;
    setup();
    fireEvent.click(screen.getByRole('button', { name: /start/i }));
    await act(async () => fireEvent.click(within(slide('First question?')).getByRole('button', { name: /a2/ })));
    expect(within(slide('First question?')).getByText('why 0')).toBeTruthy();
    fireEvent.click(within(slide('First question?')).getByRole('button', { name: /next/i }));
    await act(async () => fireEvent.click(within(slide('Second question?')).getByRole('button', { name: /b0/ })));
    await act(async () => fireEvent.click(within(slide('Second question?')).getByRole('button', { name: /see result/i })));
    expect(api).toHaveBeenCalledTimes(2); // the two checks, no submit
    expect(celebrate).not.toHaveBeenCalled();
    expect(screen.getByText('/2')).toBeTruthy(); // still gets a score
    expect(screen.getByRole('link', { name: /sign in to save your score/i }).getAttribute('href')).toBe('/login?next=%2Flearn%2Fcss%2Fbox-model');
  });
});
