import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { LessonActions } from '@/components/lesson/LessonActions';
import { Mdx } from '@/components/lesson/Mdx';
import { Quiz } from '@/components/lesson/Quiz';
import { Tasks } from '@/components/lesson/Tasks';
import { lessonNav, loadAllLessons, loadCatalog, loadLesson, publicLesson } from '@/lib/content';

type Params = Promise<{ course: string; lesson: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  return [...loadAllLessons().values()].map((l) => ({ course: l.course, lesson: l.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { course, lesson } = await params;
  const found = loadLesson(course, lesson);
  return found ? { title: found.title, description: found.summary } : {};
}

export default async function LessonPage({ params }: { params: Params }) {
  const { course: courseSlug, lesson: lessonSlug } = await params;
  const lesson = loadLesson(courseSlug, lessonSlug);
  const course = loadCatalog().find((c) => c.slug === courseSlug);
  if (!lesson || !course) notFound();
  const pub = publicLesson(lesson);
  const nav = lessonNav(lesson.id);
  const hasTasks = pub.tasks.length > 0;

  return (
    <div className={`mx-auto px-5 py-10 md:px-8 ${hasTasks ? 'max-w-[1400px]' : 'max-w-3xl'}`}>
      <div className={hasTasks ? 'grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,600px)]' : ''}>
        <article className="min-w-0 max-w-[700px]">
          <div className="font-mono text-xs text-muted">
            <Link href={`/learn/${course.slug}`} className="hover:text-ink">{course.title.toLowerCase()}</Link>
            <span className="text-faint"> / </span>{lesson.n}
            {lesson.kind === 'practice' && <span className="ml-2 rounded border border-line px-1.5 py-0.5 text-[10px] uppercase">practice</span>}
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight md:text-[2.4rem] md:leading-[1.15]">{lesson.title}</h1>
          {lesson.summary && !lesson.stub && <p className="mt-4 text-lg leading-relaxed text-ink-2">{lesson.summary}</p>}
          <div className="mt-5 flex gap-4 font-mono text-xs text-muted">
            <span>{lesson.minutes} min</span><span>+{lesson.xp} xp</span>
            {pub.tasks.length > 0 && <span>{pub.tasks.length} task{pub.tasks.length > 1 ? 's' : ''}</span>}
          </div>

          <div className="mt-10"><Mdx source={lesson.body} /></div>

          {pub.takeaways.length > 0 && (
            <section className="mt-12">
              <h2 className="label">Key takeaways</h2>
              <ul className="mt-3 space-y-2">
                {pub.takeaways.map((t, i) => (
                  <li key={i} className="flex gap-3 text-ink-2"><span className="font-mono text-sm text-accent">{i + 1}.</span>{t}</li>
                ))}
              </ul>
            </section>
          )}

          {hasTasks && <div className="mt-12 lg:hidden"><Tasks tasks={pub.tasks} placement="inline" /></div>}

          {pub.quiz.length > 0 && <div className="mt-12"><Quiz lessonId={lesson.id} questions={pub.quiz} /></div>}

          {pub.cards.length > 0 && (
            <section className="mt-12">
              <h2 className="label">Flashcards</h2>
              <p className="mt-1 text-sm text-muted">Added to your review queue when you complete the lesson.</p>
              <div className="mt-3 space-y-2">
                {pub.cards.map((c) => (
                  <details key={c.id} className="card group px-4 py-3">
                    <summary className="cursor-pointer list-none text-sm text-ink marker:hidden">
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
