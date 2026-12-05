'use client';
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';

interface ToastItem { id: number; title: string; detail?: string }
const ToastContext = createContext<(title: string, detail?: string) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const push = useCallback((title: string, detail?: string) => {
    const id = Date.now() + Math.random();
    setItems((xs) => [...xs, { id, title, detail }]);
    setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), 3500);
  }, []);
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed right-4 bottom-24 left-4 z-50 items-end sm:left-auto flex flex-col gap-2 md:bottom-5">
        {items.map((t) => (
          <div key={t.id} className="card min-w-56 border-line-strong bg-surface-2 px-4 py-3 shadow-2xl shadow-black/40">
            <div className="font-mono text-sm text-accent">{t.title}</div>
            {t.detail && <div className="mt-0.5 text-xs text-muted">{t.detail}</div>}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
