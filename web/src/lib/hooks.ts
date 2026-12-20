'use client';
import { useQuery, useQueryClient, type UseQueryResult } from '@tanstack/react-query';
import { useCallback, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import { api, type Progress, type Reward, type Stats, type User } from './api';
import { useToast } from '@/components/Toast';
import { useI18n } from '@/i18n/I18nProvider';

const noSubscribe = () => () => {};
/** False while React hydrates server HTML (including a Suspense boundary that hydrates late), true after. */
export const useHydrated = () => useSyncExternalStore(noSubscribe, () => true, () => false);

/**
 * The server renders account data as "loading". A boundary that hydrates after the query has
 * already answered must render that same first frame, or React throws a hydration mismatch.
 */
function asServerSaw<T>(q: UseQueryResult<T>, hydrated: boolean): UseQueryResult<T> {
  return hydrated ? q : ({ ...q, data: undefined, status: 'pending', isPending: true, isLoading: true, isSuccess: false } as UseQueryResult<T>);
}

const useMeQuery = () => useQuery({ queryKey: ['me'], queryFn: () => api<{ user: User | null }>('/auth/session').then((r) => r.user), retry: false });

/** The signed-in user, or null for a visitor (public lesson pages). undefined while loading. */
export const useMe = () => asServerSaw(useMeQuery(), useHydrated());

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
export const useStats = () => {
  const me = useMeQuery();
  return asServerSaw(useQuery({ queryKey: ['stats'], queryFn: () => api<Stats>('/me/stats'), enabled: !!me.data }), useHydrated());
};
export const useProgress = () => {
  const me = useMeQuery();
  return asServerSaw(useQuery({ queryKey: ['progress'], queryFn: () => api<Progress>('/progress'), enabled: !!me.data }), useHydrated());
};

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
