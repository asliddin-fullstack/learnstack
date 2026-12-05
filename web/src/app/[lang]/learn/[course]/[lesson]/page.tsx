import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { LessonOutline } from '@/components/learn/LessonOutline';
import { LessonActions } from '@/components/lesson/LessonActions';
import { Mdx } from '@/components/lesson/Mdx';
import { Quiz } from '@/components/lesson/Quiz';
import { Tasks } from '@/components/lesson/Tasks';
import { localePath, type Locale } from '@/i18n/config';
import { DICTS } from '@/i18n';
import { lessonNav, loadAllLessons, loadCatalog, loadLesson, publicLesson } from '@/lib/content';

export const dynamicParams = false;

export function generateStaticParams() {
  return [...loadAllLessons().values()].map((l) => ({ course: l.course, lesson: l.slug }));
}

export async function generateMetadata({ params }: PageProps<'/[lang]/learn/[course]/[lesson]'>): Promise<Metadata> {
  const { lang, course, lesson } = await params;
  const found = loadLesson(course, lesson, lang);
  return found ? { title: found.title, description: found.summary } : {};
}

export default async function LessonPage({ params }: PageProps<'/[lang]/learn/[course]/[lesson]'>) {
  const { lang, course: courseSlug, lesson: lessonSlug } = await params;
  const locale = lang as Locale;
  const t = DICTS[locale];
  const lesson = loadLesson(courseSlug, lessonSlug, locale);
  const course = loadCatalog(locale).find((c) => c.slug === courseSlug);
  if (!lesson || !course) notFound();
  const pub = publicLesson(lesson);
  const nav = lessonNav(lesson.id, locale);
  const hasTasks = pub.tasks.length > 0;

  // Course outline: a sidebar once there is room for it next to the text (and the editor, when there is one).
  const grid = hasTasks
    ? 'lg:grid-cols-[minmax(0,1fr)_minmax(0,560px)] 2xl:grid-cols-[230px_minmax(0,1fr)_minmax(0,600px)]'
    : 'xl:grid-cols-[230px_minmax(0,720px)] xl:justify-center';

  return (
    <div className={`mx-auto px-4 py-6 md:px-8 md:py-10 ${hasTasks ? 'max-w-[1600px]' : 'max-w-3xl xl:max-w-[1100px]'}`}>
      <div className={`grid gap-10 ${grid}`}>
        <aside className={hasTasks ? 'hidden 2xl:block' : 'hidden xl:block'}>
          <LessonOutline lessonId={lesson.id} variant="sidebar" />
        </aside>

        <article className="min-w-0 max-w-[700px]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="font-mono text-xs text-muted">
              <Link href={localePath(locale, `/learn/${course.slug}`)} className="hover:text-ink">{course.title}</Link>
              <span className="text-faint"> / </span>{lesson.n}
              {lesson.kind === 'practice' && <span className="ml-2 rounded border border-line px-1.5 py-0.5 text-[10px] uppercase">{t.lesson.practice}</span>}
            </div>
            <div className={hasTasks ? '2xl:hidden' : 'xl:hidden'}><LessonOutline lessonId={lesson.id} variant="button" /></div>
          </div>
          <h1 className="mt-4 text-[1.75rem] leading-tight font-semibold tracking-tight md:text-[2.4rem] md:leading-[1.15]">{lesson.title}</h1>
          {lesson.summary && !lesson.stub && <p className="mt-4 text-lg leading-relaxed text-ink-2">{lesson.summary}</p>}
          <div className="mt-5 flex gap-4 font-mono text-xs text-muted">
            <span>{t.common.min(lesson.minutes)}</span><span>{t.common.xp(lesson.xp)}</span>
            {hasTasks && <span>{t.lesson.tasks(pub.tasks.length)}</span>}
          </div>

          {!lesson.translated && (
            <p className="mt-6 rounded-lg border border-info/30 bg-info/[0.06] px-4 py-3 text-sm text-ink-2">{t.lesson.notTranslated}</p>
          )}

          <div className="mt-10"><Mdx source={lesson.body} labels={t.lesson} /></div>

          {pub.takeaways.length > 0 && (
            <section className="mt-12">
              <h2 className="label">{t.lesson.takeaways}</h2>
              <ul className="mt-3 space-y-2">
                {pub.takeaways.map((x, i) => (
                  <li key={i} className="flex gap-3 text-ink-2"><span className="font-mono text-sm text-accent">{i + 1}.</span>{x}</li>
                ))}
              </ul>
            </section>
          )}

          {hasTasks && <div className="mt-12 lg:hidden"><Tasks tasks={pub.tasks} placement="inline" /></div>}

          {pub.quiz.length > 0 && <div className="mt-12"><Quiz lessonId={lesson.id} questions={pub.quiz} /></div>}

          {pub.cards.length > 0 && (
            <section className="mt-12">
              <h2 className="label">{t.lesson.flashcards}</h2>
              <p className="mt-1 text-sm text-muted">{t.lesson.flashcardsHint}</p>
              <div className="mt-3 space-y-2">
                {pub.cards.map((c) => (
                  <details key={c.id} className="card group px-4 py-3">
                    <summary className="cursor-pointer list-none py-0.5 text-sm text-ink marker:hidden">
                      <span className="mr-2 font-mono text-xs text-faint group-open:text-accent">Q</span>{c.q}
                    </summary>
                    <p className="mt-2 border-t border-line pt-2 text-sm text-ink-2"><span className="mr-2 font-mono text-xs text-faint">A</span>{c.a}</p>
                  </details>
                ))}
              </div>
            </section>
          )}

          <div className="mt-12"><LessonActions lessonId={lesson.id} xp={lesson.xp} prev={nav.prev} next={nav.next} /></div>
        </article>

        {hasTasks && (
          <aside className="hidden lg:block">
            <div className="sticky top-20 max-h-[calc(100dvh-6rem)] overflow-y-auto pb-4"><Tasks tasks={pub.tasks} placement="aside" /></div>
          </aside>
        )}
      </div>
    </div>
  );
}
