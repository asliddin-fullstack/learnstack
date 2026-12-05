'use client';
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { useProgress } from '@/lib/hooks';
import { IconArrowRight, IconCheck, IconX } from '../Icons';
import { CodeTask, type TaskData } from './CodeTask';

const OPEN_EVENT = 'rm:tasks';

/** Full-screen "Your turn" workspace, opened on demand. Closing unmounts the editor; drafts persist in CodeTask's localStorage. */
export function TaskPanel({ tasks }: { tasks: TaskData[] }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const passed = new Set(useProgress().data?.tasks ?? []);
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
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden'; // the page behind must not scroll
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !(e.target instanceof HTMLElement && e.target.closest('.cm-editor'))) close();
    };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = overflow; };
  }, [open]);

  function close() {
    setOpen(false);
    opener.current?.focus();
  }

  if (!open) return null;
  const task = tasks[active];
  return (
    <section role="dialog" aria-modal aria-label={t.task.yourTurn} className="rm-slide-in fixed inset-0 z-50 flex flex-col bg-bg">
      <div className="flex h-12 shrink-0 items-center gap-3 border-b border-line px-3 md:px-4">
        <span className="label">{t.task.yourTurn}</span>
        {tasks.length > 1 && (
          <div className="flex gap-1.5 overflow-x-auto" role="tablist" aria-label={t.task.tasks}>
            {tasks.map((x, i) => (
              <button key={x.id} role="tab" aria-selected={i === active} onClick={() => setActive(i)}
                className={`flex min-h-8 shrink-0 items-center gap-1.5 rounded-md px-2.5 font-mono text-xs ${i === active ? 'bg-surface-3 text-ink' : 'text-muted hover:text-ink'}`}>
                {passed.has(x.id) && <IconCheck width={12} height={12} className="text-accent" />}{t.task.tab(i + 1)}
              </button>
            ))}
          </div>
        )}
        <button ref={closeRef} onClick={close} aria-label={t.common.close} className="ml-auto grid size-9 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink">
          <IconX width={18} height={18} />
        </button>
      </div>
      <div className="min-h-0 flex-1"><CodeTask key={task.id} task={task} passed={passed.has(task.id)} /></div>
    </section>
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
