'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useI18n } from '@/i18n/I18nProvider';
import { api, type User } from '@/lib/api';
import { Avatar, AVATAR_COLORS } from '../Avatar';
import { useToast } from '../Toast';
import { useMe, useProgress, useStats } from '@/lib/hooks';
import { useCatalog } from './CatalogContext';
import { TrackProgress } from './TrackProgress';
import { Heatmap } from './Heatmap';
import { TitleTag } from '../shop/TitleTag';

export function Profile() {
  const { t, locale, href } = useI18n();
  const me = useMe().data;
  const s = useStats().data;
  const progress = useProgress().data;
  const catalog = useCatalog();
  const [editing, setEditing] = useState(false);
  const stats = s && [
    [t.profile.level, s.level],
    [t.profile.totalXp, s.xp.toLocaleString(locale)],
    [t.profile.streak, t.header.days(s.streak)],
    [t.profile.longest, t.header.days(s.longestStreak)],
    [t.profile.lessonsDone, s.lessonsCompleted],
    [t.profile.cardsReviewed, s.cardsReviewed],
  ];
  return (
    <div className="page-wide">
      {!me && <div className="card h-[14.5rem] animate-pulse" aria-busy="true" />}
      {me && (editing ? <ProfileForm me={me} onDone={() => setEditing(false)} /> : (
        <div className="card overflow-hidden">
          <div className={`h-28 ${me.equipped?.background ? `rm-bg rm-${me.equipped.background}` : 'bg-surface-2'}`} />
          <div className="-mt-9 flex flex-wrap items-end gap-4 px-5 pb-5">
            <span className="rounded-full bg-surface p-1"><Avatar user={me} className="size-16 text-xl" /></span>
            <div className="min-w-0 flex-1 pt-10">
              <h1 className="text-2xl font-semibold tracking-tight">{me.name}</h1>
              {me.equipped?.title && <TitleTag id={me.equipped.title} className="text-xs" />}
              <p className="font-mono text-xs text-muted">{me.email}</p>
              {me.bio && <p className="mt-2 max-w-prose text-sm text-ink-2">{me.bio}</p>}
            </div>
            <div className="flex gap-2">
              <Link href={href('/learn/shop')} className="btn-ghost min-h-10">{t.nav.shop}</Link>
              <button onClick={() => setEditing(true)} className="btn-ghost min-h-10">{t.profile.edit}</button>
            </div>
          </div>
        </div>
      ))}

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
        <div className="mt-4">{s && <Heatmap activity={s.activity} />}</div>
      </section>

      <section className="mt-10">
        <h2 className="label">{t.profile.tracks}</h2>
        {progress ? <TrackProgress catalog={catalog} progress={progress} /> : <div className="card mt-4 h-40 animate-pulse" />}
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

const NAME_MAX = 40;
const BIO_MAX = 160;

function ProfileForm({ me, onDone }: { me: User; onDone: () => void }) {
  const { t } = useI18n();
  const toast = useToast();
  const qc = useQueryClient();
  const [name, setName] = useState(me.name);
  const [bio, setBio] = useState(me.bio);
  const [avatar, setAvatar] = useState<string>(me.avatarColor ?? (me.photoUrl ? 'photo' : 'sage'));
  const save = useMutation({
    mutationFn: () => api<{ user: User }>('/auth/me', { method: 'PATCH', body: { displayName: name.trim(), bio: bio.trim(), avatarColor: avatar } }),
    onSuccess: ({ user }) => { qc.setQueryData(['me'], user); toast(t.profile.saved); onDone(); },
    onError: () => toast(t.profile.saveFailed),
  });
  const preview = { name: name.trim() || me.name, avatarColor: avatar, avatarUrl: avatar === 'photo' ? me.photoUrl : null };
  const field = 'mt-1.5 w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none';
  const choices = [...(me.photoUrl ? ['photo'] : []), ...Object.keys(AVATAR_COLORS)];

  return (
    <form className="card grid gap-5 p-5 sm:grid-cols-[auto_1fr]" onSubmit={(e) => { e.preventDefault(); if (name.trim()) save.mutate(); }}>
      <Avatar user={preview} className="size-16 text-xl" />
      <div className="grid gap-4">
        <label className="block">
          <span className="label">{t.profile.name}</span>
          <input className={field} value={name} maxLength={NAME_MAX} required onChange={(e) => setName(e.target.value)} autoComplete="nickname" />
        </label>
        <label className="block">
          <span className="flex justify-between"><span className="label">{t.profile.bio}</span><span className="font-mono text-[11px] text-faint">{t.profile.chars(bio.length, BIO_MAX)}</span></span>
          <textarea className={`${field} min-h-20 resize-y`} value={bio} maxLength={BIO_MAX} placeholder={t.profile.bioPlaceholder} onChange={(e) => setBio(e.target.value)} />
        </label>
        <fieldset>
          <legend className="label">{t.profile.avatar}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {choices.map((c) => (
              <button key={c} type="button" onClick={() => setAvatar(c)} aria-pressed={avatar === c}
                aria-label={c === 'photo' ? t.profile.photo : `${t.profile.initials}: ${c}`} title={c === 'photo' ? t.profile.photo : c}
                className={`rounded-full p-0.5 ring-2 transition ${avatar === c ? 'ring-accent' : 'ring-transparent hover:ring-line-strong'}`}>
                <Avatar user={{ name: preview.name, avatarColor: c, avatarUrl: c === 'photo' ? me.photoUrl : null }} className="size-9 text-sm" />
              </button>
            ))}
          </div>
        </fieldset>
        <div className="flex gap-2">
          <button type="submit" className="btn-primary min-h-10 px-4" disabled={save.isPending || !name.trim()}>{save.isPending ? t.profile.saving : t.profile.save}</button>
          <button type="button" className="btn-ghost min-h-10 px-4" onClick={onDone}>{t.profile.cancel}</button>
        </div>
      </div>
    </form>
  );
}
