import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CourseQuiz } from '@/components/learn/CourseQuiz';
import { localePath, type Locale } from '@/i18n/config';
import { DICTS } from '@/i18n';
import { loadAllLessons, loadCatalog } from '@/lib/content';

export const dynamicParams = false;

/** Only courses whose lessons have quiz questions get a review quiz. */
export function generateStaticParams() {
  const all = loadAllLessons();
  return loadCatalog()
    .filter((c) => c.lessons.some((l) => all.get(`${c.slug}/${l.slug}`)?.quiz.length))
    .map((c) => ({ course: c.slug }));
}

export async function generateMetadata({ params }: PageProps<'/[lang]/learn/[course]/quiz'>): Promise<Metadata> {
  const { lang, course } = await params;
  const found = loadCatalog(lang).find((c) => c.slug === course);
  return found ? { title: `${found.title} · ${DICTS[lang as Locale].quiz.courseTitle}` } : {};
}

export default async function CourseQuizPage({ params }: PageProps<'/[lang]/learn/[course]/quiz'>) {
  const { lang, course: slug } = await params;
  const locale = lang as Locale;
  const t = DICTS[locale];
  const course = loadCatalog(locale).find((c) => c.slug === slug);
  if (!course) notFound();
  const all = loadAllLessons(locale);
  const lessonIds = course.lessons.map((l) => `${slug}/${l.slug}`);
  // Questions and options only: the answer key stays on the server, and each pick is checked there.
  const pool = lessonIds.flatMap((id) => (all.get(id)?.quiz ?? []).map(({ q, options }, index) => ({ q, options, lessonId: id, index })));
  if (!pool.length) notFound();
  return (
    <div className="mx-auto max-w-3xl px-4 py-6 md:px-8 md:py-10">
      <Link href={localePath(locale, `/learn/${slug}`)} className="font-mono text-xs text-muted hover:text-ink">← {course.title}</Link>
      <h1 className="mt-2 mb-8 text-3xl font-semibold tracking-tight">{t.course.reviewQuiz}</h1>
      <CourseQuiz courseSlug={slug} lessonIds={lessonIds} pool={pool} />
    </div>
  );
}
