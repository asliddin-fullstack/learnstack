import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CourseLessons } from '@/components/learn/CourseLessons';
import { localePath, type Locale } from '@/i18n/config';
import { DICTS } from '@/i18n';
import { catalogSummary, loadAllLessons, loadCatalog } from '@/lib/content';

export const dynamicParams = false;

export function generateStaticParams() {
  return loadCatalog().map((c) => ({ course: c.slug }));
}

export async function generateMetadata({ params }: PageProps<'/[lang]/learn/[course]'>): Promise<Metadata> {
  const { lang, course } = await params;
  const found = loadCatalog(lang).find((c) => c.slug === course);
  return found ? { title: found.title } : {};
}

export default async function CoursePage({ params }: PageProps<'/[lang]/learn/[course]'>) {
  const { lang, course: slug } = await params;
  const t = DICTS[lang as Locale];
  const course = catalogSummary(lang as Locale).find((c) => c.slug === slug);
  const raw = loadCatalog().find((c) => c.slug === slug);
  if (!course || !raw) notFound();
  const minutes = course.lessons.reduce((m, l) => m + l.minutes, 0);
  const all = loadAllLessons();
  const hasQuiz = course.lessons.some((l) => all.get(l.id)?.quiz.length);
  return (
    <div className="mx-auto max-w-3xl px-5 py-10 md:px-8">
      <div className="font-mono text-xs text-muted">{t.common.tracks[course.track]} · {t.course.label(String(course.n).padStart(2, '0'))}{course.optional && ` · ${t.common.optional}`}</div>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">{course.title}</h1>
      <p className="mt-3 font-mono text-xs text-muted">
        {t.common.lessons(course.lessons.length)} · {t.course.hours(Math.round(minutes / 60 * 10) / 10)} · {raw.source}
      </p>
      <div className="mt-8"><CourseLessons lessons={course.lessons} /></div>
      {hasQuiz && (
        <Link href={localePath(lang as Locale, `/learn/${slug}/quiz`)} className="card mt-4 flex items-center justify-between gap-4 px-5 py-4 hover:border-line-strong">
          <span>
            <span className="block font-medium text-ink">{t.course.reviewQuiz}</span>
            <span className="font-mono text-[11px] text-muted">{t.course.reviewQuizHint}</span>
          </span>
          <span aria-hidden className="text-muted">→</span>
        </Link>
      )}
    </div>
  );
}
