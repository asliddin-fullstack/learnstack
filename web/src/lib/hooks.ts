'use client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { api, type Progress, type Reward, type Stats, type User } from './api';
import { useToast } from '@/components/Toast';
import { useI18n } from '@/i18n/I18nProvider';

export const useMe = () => useQuery({ queryKey: ['me'], queryFn: () => api<{ user: User }>('/auth/me').then((r) => r.user), retry: false });
export const useStats = () => useQuery({ queryKey: ['stats'], queryFn: () => api<Stats>('/me/stats') });
export const useProgress = () => useQuery({ queryKey: ['progress'], queryFn: () => api<Progress>('/progress') });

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
