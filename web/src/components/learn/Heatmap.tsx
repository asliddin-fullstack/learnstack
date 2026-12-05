'use client';
import { useI18n } from '@/i18n/I18nProvider';

/** Last 12 weeks of XP, one square per day, oldest top-left. */
export function Heatmap({ activity }: { activity: { date: string; xp: number }[] }) {
  const { t } = useI18n();
  const byDate = new Map(activity.map((a) => [a.date, a.xp]));
  const today = new Date();
  const days = Array.from({ length: 84 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (83 - i));
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const xp = byDate.get(key) ?? 0;
    return { key, xp, level: xp === 0 ? 0 : xp < 30 ? 1 : xp < 80 ? 2 : 3 };
  });
  return (
    <div>
      <div className="grid grid-flow-col grid-rows-7 gap-[3px]" role="img" aria-label={t.heatmap.aria(days.filter((d) => d.xp > 0).length)}>
        {days.map((d) => <span key={d.key} title={`${d.key}: ${d.xp} xp`} className={`heat-${d.level} aspect-square rounded-[3px]`} />)}
      </div>
      <div className="mt-2 flex items-center justify-end gap-1 font-mono text-[10px] text-faint">
        {t.heatmap.less} {[0, 1, 2, 3].map((l) => <span key={l} className={`heat-${l} size-2.5 rounded-[2px]`} />)} {t.heatmap.more}
      </div>
    </div>
  );
}
