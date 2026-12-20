'use client';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { SHOP_ITEMS, SHOP_KINDS, type ShopItem, type ShopKind } from '@learnstack/content/shop.js';
import { useI18n } from '@/i18n/I18nProvider';
import { api, type User } from '@/lib/api';
import { useMe } from '@/lib/hooks';
import { Avatar } from '../Avatar';
import { IconCoin } from '../Icons';
import { useToast } from '../Toast';
import { AvatarArt } from '../shop/AvatarArt';

interface ShopState { coins: number; owned: string[]; user: User }

const RARITY_STYLE: Record<string, string> = {
  common: 'text-muted border-line-strong',
  rare: 'text-info border-info/50',
  epic: 'text-[#b4a6e0] border-[#b4a6e0]/50',
  legendary: 'text-amber border-amber/60',
};

export function Shop() {
  const { t, locale } = useI18n();
  const me = useMe().data;
  const toast = useToast();
  const qc = useQueryClient();
  const [kind, setKind] = useState<ShopKind>('avatar');
  const [confirming, setConfirming] = useState<string | null>(null);
  const shop = useQuery({ queryKey: ['shop'], queryFn: () => api<ShopState>('/shop') });

  const apply = (s: ShopState) => {
    qc.setQueryData(['shop'], s);
    qc.setQueryData(['me'], s.user);
    qc.invalidateQueries({ queryKey: ['stats'] });
  };
  const buy = useMutation({
    mutationFn: (item: ShopItem) => api<ShopState>('/shop/buy', { method: 'POST', body: { itemId: item.id } }),
    onSuccess: (s, item) => { apply(s); setConfirming(null); toast(t.shop.bought(item.name[locale])); },
    onError: () => { setConfirming(null); toast(t.shop.failed); },
  });
  const equip = useMutation({
    mutationFn: (v: { kind: ShopKind; itemId: string | null }) => api<ShopState>('/shop/equip', { method: 'POST', body: v }),
    onSuccess: apply,
    onError: () => toast(t.shop.failed),
  });

  const coins = shop.data?.coins ?? 0;
  const owned = new Set(shop.data?.owned ?? []);
  const user = shop.data?.user ?? me ?? undefined;
  const items = SHOP_ITEMS.filter((i) => i.kind === kind);
  const busy = buy.isPending || equip.isPending;

  return (
    <div className="mx-auto max-w-5xl px-5 py-10 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-xl">
          <h1 className="text-2xl font-semibold tracking-tight">{t.shop.title}</h1>
          <p className="mt-2 text-sm text-ink-2">{t.shop.intro}</p>
        </div>
        <div className="card flex items-center gap-3 px-4 py-3" aria-live="polite">
          <IconCoin className="text-amber" />
          <div>
            <div className="label">{t.shop.balance}</div>
            <div className="font-mono text-xl font-semibold">{shop.data ? coins.toLocaleString(locale) : '…'}</div>
          </div>
        </div>
      </div>

      <div role="tablist" aria-label={t.shop.title} className="mt-8 flex flex-wrap gap-1.5">
        {SHOP_KINDS.map((k) => {
          const all = SHOP_ITEMS.filter((i) => i.kind === k);
          return (
            <button key={k} role="tab" aria-selected={kind === k} onClick={() => { setKind(k); setConfirming(null); }}
              className={`rounded-lg border px-3.5 py-2 text-sm transition-colors ${kind === k ? 'border-accent/60 bg-accent/10 text-accent' : 'border-line text-muted hover:border-line-strong hover:text-ink'}`}>
              {t.shop.kinds[k]} <span className="ml-1 font-mono text-[11px] text-faint">{all.filter((i) => owned.has(i.id)).length}/{all.length}</span>
            </button>
          );
        })}
      </div>

      <div role="tabpanel" className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((item) => {
          const has = owned.has(item.id);
          const on = user?.equipped?.[item.kind] === item.id;
          const short = item.price - coins;
          return (
            <div key={item.id} className={`card flex flex-col overflow-hidden ${on ? 'border-accent/60' : ''}`}>
              <Preview item={item} user={user} />
              <div className="flex flex-1 flex-col gap-2 p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-medium leading-snug">{item.name[locale]}</div>
                  <span className={`shrink-0 rounded border px-1.5 py-px font-mono text-[10px] uppercase tracking-wide ${RARITY_STYLE[item.rarity]}`}>{t.shop.rarity[item.rarity]}</span>
                </div>
                <div className="mt-auto">
                  {has ? (
                    <button disabled={busy} onClick={() => equip.mutate({ kind: item.kind, itemId: on ? null : item.id })}
                      className={`${on ? 'btn-ghost' : 'btn-primary'} min-h-9 w-full text-sm`}>
                      {on ? t.shop.unequip : t.shop.equip}
                    </button>
                  ) : (
                    <>
                      <button disabled={busy || short > 0 || !shop.data}
                        onClick={() => (confirming === item.id ? buy.mutate(item) : setConfirming(item.id))}
                        className={`${confirming === item.id ? 'btn-primary' : 'btn-ghost'} inline-flex min-h-9 w-full items-center justify-center gap-1.5 text-sm disabled:opacity-50`}>
                        <IconCoin width={14} height={14} className="text-amber" />
                        {confirming === item.id ? t.shop.confirm(item.price) : t.shop.buy(item.price)}
                      </button>
                      {short > 0 && shop.data && <p className="mt-1.5 text-center text-[11px] text-faint">{t.shop.need(short)}</p>}
                    </>
                  )}
                  {on && <p className="mt-1.5 text-center font-mono text-[11px] text-accent">✓ {t.shop.equipped}</p>}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** How the item looks on you: avatars and frames on your avatar, backgrounds as a banner, titles under your name. */
function Preview({ item, user }: { item: ShopItem; user?: User }) {
  const { locale } = useI18n();
  const base = user ?? { name: '?', avatarUrl: null, avatarColor: 'sage' };
  const box = 'grid h-28 place-items-center bg-surface-2';
  if (item.kind === 'avatar') return <div className={box}><AvatarArt id={item.id} className="size-20" /></div>;
  if (item.kind === 'frame') return <div className={box}><Avatar user={{ ...base, equipped: { ...user?.equipped, frame: item.id } }} className="size-16 text-xl" /></div>;
  if (item.kind === 'background') return <div className={`rm-bg rm-${item.id} grid h-28 place-items-center`}><Avatar user={base} className="size-12 text-base" /></div>;
  return (
    <div className={`${box} px-3 text-center`}>
      <div>
        <div className="text-sm font-medium">{base.name}</div>
        <div className="mt-1 font-mono text-xs text-accent">« {item.name[locale]} »</div>
      </div>
    </div>
  );
}
