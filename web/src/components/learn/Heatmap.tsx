'use client';
import { useI18n } from '@/i18n/I18nProvider';

const DAYS = 84; // the API sends the last 12 weeks
const GAP = 3;

const keyOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const weekday = (d: Date) => (d.getDay() + 6) % 7; // Monday = 0

/** Last 12 weeks of XP as a calendar: one column per week (Monday on top), small fixed squares, month and weekday labels. */
export function Heatmap({ activity, cell = 13 }: { activity: { date: string; xp: number }[]; cell?: number }) {
  const CELL = cell;
  const { t, locale } = useI18n();
  const byDate = new Map(activity.map((a) => [a.date, a.xp]));
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const first = addDays(today, -(DAYS - 1));
  const gridStart = addDays(first, -weekday(first));
  const weeks = Math.ceil((weekday(first) + DAYS) / 7);
  const todayKey = keyOf(today);

  const columns = Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, r) => {
    const d = addDays(gridStart, w * 7 + r);
    const key = keyOf(d);
    const inRange = key >= keyOf(first) && key <= todayKey;
    const xp = byDate.get(key) ?? 0;
    return { d, key, inRange, xp, level: xp === 0 ? 0 : xp < 30 ? 1 : xp < 80 ? 2 : 3 };
  }));

  const monthFmt = new Intl.DateTimeFormat(locale, { month: 'short' });
  const dayFmt = new Intl.DateTimeFormat(locale, { weekday: 'short' });
  const dateFmt = new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short' });
  // A month label sits over the first week that contains the 1st of that month (or over the first column).
  const monthLabels = columns.map((col, w) => {
    const firstDay = col.find((c) => c.inRange)?.d ?? col[0].d;
    const starts = w === 0 || col.some((c) => c.d.getDate() === 1);
    return starts ? monthFmt.format(w === 0 ? firstDay : col.find((c) => c.d.getDate() === 1)!.d) : '';
  });
  // Don't crowd the first column's label against the next month's.
  if (monthLabels[1] || monthLabels[2]) monthLabels[0] = '';
  const activeDays = activity.filter((a) => a.xp > 0).length;
  const totalXp = activity.reduce((n, a) => n + a.xp, 0);

  return (
    <div className="inline-block max-w-full overflow-x-auto">
      <div role="img" aria-label={t.heatmap.aria(activeDays)} className="grid"
        style={{ gridTemplateColumns: `auto repeat(${weeks}, ${CELL}px)`, gridTemplateRows: `14px repeat(7, ${CELL}px)`, gap: GAP }}>
        <span />
        {monthLabels.map((m, w) => <span key={w} className="overflow-visible whitespace-nowrap font-mono text-[10px] leading-none text-faint">{m}</span>)}
        {Array.from({ length: 7 }, (_, r) => (
          <Row key={r} label={r % 2 === 0 ? dayFmt.format(addDays(gridStart, r)) : ''}>
            {columns.map((col) => {
              const c = col[r];
              if (!c.inRange) return <span key={c.key} />;
              const isToday = c.key === todayKey;
              return (
                <span key={c.key} title={`${dateFmt.format(c.d)}${isToday ? ` (${t.heatmap.today})` : ''}: ${c.xp} XP`}
                  className={`heat-${c.level} rounded-[3px] ${isToday ? 'outline outline-1 outline-offset-1 outline-accent/70' : ''}`} />
              );
            })}
          </Row>
        ))}
      </div>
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
      <span className="flex items-center justify-end pr-1.5 font-mono text-[10px] leading-none text-faint">{label}</span>
      {children}
    </>
  );
}
