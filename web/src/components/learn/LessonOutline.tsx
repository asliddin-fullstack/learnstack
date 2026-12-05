'use client';
import { useEffect, useState } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { useProgress } from '@/lib/hooks';
import { IconList, IconX } from '../Icons';
import { LAST_LESSON_KEY, useCatalog } from './CatalogContext';
import { CourseLessons } from './CourseLessons';

/** The current course's lessons: a sticky sidebar on wide screens, a slide-over drawer elsewhere. */
export function LessonOutline({ lessonId, variant }: { lessonId: string; variant: 'sidebar' | 'button' }) {
  const { t } = useI18n();
  const course = useCatalog().find((c) => c.lessons.some((l) => l.id === lessonId));
  const done = new Set(useProgress().data?.lessons ?? []);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (variant === 'button') localStorage.setItem(LAST_LESSON_KEY, lessonId);
  }, [lessonId, variant]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!course) return null;
  const count = course.lessons.filter((l) => done.has(l.id)).length;
  const list = <CourseLessons lessons={course.lessons} currentId={lessonId} compact onNavigate={() => setOpen(false)} />;

  if (variant === 'sidebar') {
    return (
      <nav aria-label={t.lesson.contents} className="sticky top-20 max-h-[calc(100dvh-6rem)] overflow-y-auto pr-1 pb-4">
        <div className="label mb-1">{t.lesson.contents}</div>
        <div className="mb-3 text-sm font-medium text-ink">{course.title}</div>
        {list}
      </nav>
    );
  }

  return (
    <>
      <button onClick={() => setOpen(true)} aria-expanded={open}
        className="flex min-h-10 items-center gap-2 rounded-lg border border-line px-3 font-mono text-xs text-ink-2 hover:border-line-strong hover:text-ink">
        <IconList width={15} height={15} />{t.lesson.contents}<span className="text-muted">{count}/{course.lessons.length}</span>
      </button>
      {open && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <nav aria-label={t.lesson.contents} onClick={(e) => e.stopPropagation()}
            className="absolute inset-y-0 left-0 w-[min(22rem,88vw)] overflow-y-auto border-r border-line-strong bg-surface p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl">
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <div className="label">{t.lesson.contents}</div>
                <div className="mt-1 text-sm font-medium text-ink">{course.title}</div>
              </div>
              <button onClick={() => setOpen(false)} aria-label={t.common.close} className="grid size-10 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink" autoFocus>
                <IconX width={18} height={18} />
              </button>
            </div>
            {list}
          </nav>
        </div>
      )}
    </>
  );
}
