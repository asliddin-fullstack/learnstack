'use client';
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { IconArrowRight, IconX } from '../Icons';
import type { TaskData } from './CodeTask';
import { Tasks } from './Tasks';

const OPEN_EVENT = 'rm:tasks';

/** "Your turn" side panel, opened on demand. Closing unmounts the editor; drafts persist in CodeTask's localStorage. */
export function TaskPanel({ tasks }: { tasks: TaskData[] }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const onOpen = () => { opener.current = document.activeElement as HTMLElement | null; setOpen(true); };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !(e.target instanceof HTMLElement && e.target.closest('.cm-editor'))) close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  function close() {
    setOpen(false);
    opener.current?.focus();
  }

  if (!open) return null;
  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40 lg:bg-transparent" onClick={close} aria-hidden />
      <section role="dialog" aria-label={t.task.yourTurn}
        className="rm-slide-in fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-line-strong bg-bg shadow-2xl shadow-black/40 md:w-[600px]">
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-line px-4">
          <span className="font-mono text-xs text-muted">{t.lesson.tasks(tasks.length)}</span>
          <button ref={closeRef} onClick={close} aria-label={t.common.close} className="grid size-10 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink">
            <IconX width={18} height={18} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom))]"><Tasks tasks={tasks} /></div>
      </section>
    </>
  );
}

/** Opens the TaskPanel: a small button by the lesson title, or a callout after the theory. */
export function TaskButton({ count, variant }: { count: number; variant: 'compact' | 'card' }) {
  const { t } = useI18n();
  const open = () => window.dispatchEvent(new Event(OPEN_EVENT));
  if (variant === 'compact') {
    return (
      <button onClick={open} className="flex min-h-10 items-center gap-2 rounded-lg border border-accent/40 px-3 font-mono text-xs text-accent hover:border-accent">
        {t.task.yourTurn}<span className="text-muted">{count}</span>
      </button>
    );
  }
  return (
    <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
      <div>
        <div className="font-medium text-ink">{t.task.yourTurn}</div>
        <div className="font-mono text-xs text-muted">{t.lesson.tasks(count)}</div>
      </div>
      <button onClick={open} className="btn-primary min-h-10 px-4">{t.task.openEditor}<IconArrowRight width={15} height={15} /></button>
    </div>
  );
}
