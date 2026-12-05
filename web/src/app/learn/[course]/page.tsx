import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CourseLessons } from '@/components/learn/CourseLessons';
import { catalogSummary, loadCatalog } from '@/lib/content';

type Params = Promise<{ course: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  return loadCatalog().map((c) => ({ course: c.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { course } = await params;
  const found = loadCatalog().find((c) => c.slug === course);
  return found ? { title: found.title } : {};
}

export default async function CoursePage({ params }: { params: Params }) {
  const { course: slug } = await params;
  const course = catalogSummary().find((c) => c.slug === slug);
  const raw = loadCatalog().find((c) => c.slug === slug);
  if (!course || !raw) notFound();
  const minutes = course.lessons.reduce((m, l) => m + l.minutes, 0);
  return (
    <div className="mx-auto max-w-3xl px-5 py-10 md:px-8">
      <div className="font-mono text-xs text-muted">course {String(course.n).padStart(2, '0')}</div>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">{course.title}</h1>
      <p className="mt-3 font-mono text-xs text-muted">
        {course.lessons.length} lessons · about {Math.round(minutes / 60 * 10) / 10} h · {raw.source}
      </p>
      <div className="mt-8"><CourseLessons lessons={course.lessons} /></div>
    </div>
  );
}
