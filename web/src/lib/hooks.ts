'use client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { usePathname } from 'next/navigation';
import { api, type Progress, type Reward, type Stats, type User } from './api';
import { useToast } from '@/components/Toast';
import { useI18n } from '@/i18n/I18nProvider';

/** The signed-in user, or null for a visitor (public lesson pages). undefined while loading. */
export const useMe = () => useQuery({ queryKey: ['me'], queryFn: () => api<{ user: User | null }>('/auth/session').then((r) => r.user), retry: false });

/** True once the API has said there is no session: a visitor reading a public lesson. False while still loading. */
export function useGuest() {
  return useMe().data === null;
}

/** Login URL that comes back to the current page after signing in. */
export function useSignInHref() {
  const { href } = useI18n();
  const pathname = usePathname();
  return `${href('/login')}?next=${encodeURIComponent(pathname)}`;
}

// Account data is only fetched once someone is signed in, so visitors never hit 401s.
export const useStats = () => { const me = useMe(); return useQuery({ queryKey: ['stats'], queryFn: () => api<Stats>('/me/stats'), enabled: !!me.data }); };
export const useProgress = () => { const me = useMe(); return useQuery({ queryKey: ['progress'], queryFn: () => api<Progress>('/progress'), enabled: !!me.data }); };

/** Refresh XP/progress after an XP-earning action and announce what was earned. */
export function useCelebrate() {
  const qc = useQueryClient();
  const toast = useToast();
  const { t } = useI18n();
  return useCallback(
    (reward: Reward) => {
      qc.invalidateQueries({ queryKey: ['stats'] });
      qc.invalidateQueries({ queryKey: ['progress'] });
      if (reward.xpGained > 0) toast(`+${reward.xpGained} XP`);
      for (const b of reward.newBadges) {
        const [title, description] = t.badges[b.key] ?? [b.title, b.description];
        toast(t.toast.badge(title), description);
      }
    },
    [qc, toast, t],
  );
}
