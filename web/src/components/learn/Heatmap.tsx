'use client';
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/i18n/I18nProvider';

const MAX_WEEKS = 53; // the API sends a little over a year
const MIN_WEEKS = 8;
const TARGET = 14; // preferred square size; the real size stretches so the grid fills its box
const GAP = 3;
const LABEL_W = 30;

const keyOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const weekday = (d: Date) => (d.getDay() + 6) % 7; // Monday = 0

/**
 * XP calendar: one column per week (Monday on top), ending with the current week.
 * It shows as many weeks as fit the container, so it always fills the full width.
 */
export function Heatmap({ activity }: { activity: { date: string; xp: number }[] }) {
  const { t, locale } = useI18n();
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const avail = Math.max(0, width - LABEL_W);
  const weeks = Math.min(MAX_WEEKS, Math.max(MIN_WEEKS, Math.floor(avail / (TARGET + GAP))));
  const cell = width ? Math.max(8, Math.min(22, (avail - GAP * weeks) / weeks)) : TARGET;

  const byDate = new Map(activity.map((a) => [a.date, a.xp]));
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const todayKey = keyOf(today);
  const gridStart = addDays(today, -weekday(today) - (weeks - 1) * 7);

  const columns = Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, r) => {
    const d = addDays(gridStart, w * 7 + r);
    const key = keyOf(d);
    const xp = byDate.get(key) ?? 0;
    return { d, key, future: key > todayKey, xp, level: xp === 0 ? 0 : xp < 30 ? 1 : xp < 80 ? 2 : 3 };
  }));

  const monthFmt = new Intl.DateTimeFormat(locale, { month: 'short' });
  const dayFmt = new Intl.DateTimeFormat(locale, { weekday: 'short' });
  const dateFmt = new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  // A month label sits over the week that contains the 1st; skip one that would collide with the previous label.
  let lastLabel = -3;
  const monthLabels = columns.map((col, w) => {
    const first = col.find((c) => c.d.getDate() === 1);
    if (!first || w - lastLabel < 3) return '';
    lastLabel = w;
    return monthFmt.format(first.d);
  });

  const shownKeys = new Set(columns.flat().map((c) => c.key));
  const shown = activity.filter((a) => shownKeys.has(a.date));
  const activeDays = shown.filter((a) => a.xp > 0).length;
  const totalXp = shown.reduce((n, a) => n + a.xp, 0);

  return (
    <div ref={box} className="w-full">
      {width > 0 && (
        <div role="img" aria-label={t.heatmap.aria(activeDays, weeks)} className="grid"
          style={{ gridTemplateColumns: `${LABEL_W - GAP}px repeat(${weeks}, ${cell}px)`, gridTemplateRows: `14px repeat(7, ${cell}px)`, gap: GAP }}>
          <span />
          {monthLabels.map((m, w) => <span key={w} className="overflow-visible whitespace-nowrap font-mono text-[10px] leading-none text-faint">{m}</span>)}
          {Array.from({ length: 7 }, (_, r) => (
            <Row key={r} label={r % 2 === 0 ? dayFmt.format(addDays(gridStart, r)) : ''}>
              {columns.map((col) => {
                const c = col[r];
                if (c.future) return <span key={c.key} />;
                const isToday = c.key === todayKey;
                return (
                  <span key={c.key} title={`${dateFmt.format(c.d)}${isToday ? ` (${t.heatmap.today})` : ''}: ${c.xp} XP`}
                    className={`heat-${c.level} rounded-[3px] ${isToday ? 'outline outline-1 outline-offset-1 outline-accent/70' : ''}`} />
                );
              })}
            </Row>
          ))}
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 font-mono text-[10px] text-faint">
        <span>{t.heatmap.summary(activeDays, totalXp.toLocaleString(locale))}</span>
        <span className="flex items-center gap-1">
          {t.heatmap.less} {[0, 1, 2, 3].map((l) => <span key={l} className={`heat-${l} size-2.5 rounded-[2px]`} />)} {t.heatmap.more}
        </span>
      </div>
    </div>
  );
}

/** One weekday row: its label, then one cell per week. Fragments keep everything in the parent grid. */
function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <span className="flex items-center font-mono text-[10px] leading-none text-faint">{label}</span>
      {children}
    </>
  );
}
