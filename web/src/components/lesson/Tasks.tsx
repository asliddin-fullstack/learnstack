'use client';
import { useEffect, useState } from 'react';
import { useProgress } from '@/lib/hooks';
import { IconCheck } from '../Icons';
import { CodeTask, type TaskData } from './CodeTask';

/** Rendered in two slots (inline on small screens, sidebar on large); only the matching one mounts an editor. */
export function Tasks({ tasks, placement }: { tasks: TaskData[]; placement: 'inline' | 'aside' }) {
  const [active, setActive] = useState(0);
  const [wide, setWide] = useState<boolean | null>(null);
  const passed = new Set(useProgress().data?.tasks ?? []);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const update = () => setWide(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  if (wide === null || wide !== (placement === 'aside')) return null;
  const task = tasks[active];
  return (
    <div className="space-y-3">
      {tasks.length > 1 && (
        <div className="flex gap-1.5" role="tablist" aria-label="Tasks">
          {tasks.map((t, i) => (
            <button key={t.id} role="tab" aria-selected={i === active} onClick={() => setActive(i)}
              className={`flex items-center gap-1.5 rounded-md border px-3 py-1.5 font-mono text-xs ${i === active ? 'border-line-strong bg-surface-3 text-ink' : 'border-line text-muted hover:text-ink'}`}>
              {passed.has(t.id) && <IconCheck width={12} height={12} className="text-accent" />}Task {i + 1}
            </button>
          ))}
        </div>
      )}
      <CodeTask key={task.id} task={task} passed={passed.has(task.id)} />
    </div>
  );
}
