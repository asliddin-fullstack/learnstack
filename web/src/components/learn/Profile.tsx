'use client';
import { useI18n } from '@/i18n/I18nProvider';
import { useMe, useStats } from '@/lib/hooks';
import { Heatmap } from './Heatmap';

export function Profile() {
  const { t, locale } = useI18n();
  const me = useMe().data;
  const s = useStats().data;
  const stats = s && [
    [t.profile.level, s.level],
    [t.profile.totalXp, s.xp.toLocaleString(locale)],
    [t.profile.streak, t.header.days(s.streak)],
    [t.profile.longest, t.header.days(s.longestStreak)],
    [t.profile.lessonsDone, s.lessonsCompleted],
    [t.profile.cardsReviewed, s.cardsReviewed],
  ];
  return (
    <div className="mx-auto max-w-4xl px-5 py-10 md:px-8">
      <div className="flex items-center gap-4">
        {me?.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={me.avatarUrl} alt="" referrerPolicy="no-referrer" className="size-14 rounded-full border border-line-strong" />
        ) : (
          <span className="grid size-14 place-items-center rounded-full border border-line-strong bg-surface-2 text-lg font-semibold">{me?.name[0]}</span>
        )}
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{me?.name ?? ' '}</h1>
          <p className="font-mono text-xs text-muted">{me?.email}</p>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {stats ? stats.map(([label, value]) => (
          <div key={label} className="card p-4">
            <div className="label">{label}</div>
            <div className="mt-1.5 text-xl font-semibold">{value}</div>
          </div>
        )) : Array.from({ length: 6 }, (_, i) => <div key={i} className="h-20 animate-pulse rounded-xl bg-surface" />)}
      </div>

      <section className="card mt-6 p-6">
        <h2 className="label">{t.profile.weeks}</h2>
        <div className="mt-4 max-w-md">{s && <Heatmap activity={s.activity} />}</div>
      </section>

      <section className="mt-10">
        <h2 className="label">{t.profile.badges} · {s?.badges.filter((b) => b.earnedAt).length ?? 0}/{s?.badges.length ?? 0}</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {s?.badges.map((b) => { const [title, description] = t.badges[b.key] ?? [b.title, b.description]; return (
            <div key={b.key} className={`card flex items-center gap-4 p-4 ${b.earnedAt ? '' : 'opacity-45'}`}>
              <span className={`grid size-10 shrink-0 place-items-center rounded-lg border font-mono text-xs ${b.earnedAt ? 'border-accent/50 bg-accent/10 text-accent' : 'border-line-strong text-faint'}`}>
                {title.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
              </span>
              <div className="min-w-0">
                <div className="font-medium">{title}</div>
                <div className="text-xs text-muted">{description}{b.earnedAt && ` · ${new Date(b.earnedAt).toLocaleDateString(locale)}`}</div>
              </div>
            </div>
          ); })}
        </div>
      </section>
    </div>
  );
}
