'use client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { api, type Progress, type Reward, type Stats, type User } from './api';
import { useToast } from '@/components/Toast';

export const useMe = () => useQuery({ queryKey: ['me'], queryFn: () => api<{ user: User }>('/auth/me').then((r) => r.user), retry: false });
export const useStats = () => useQuery({ queryKey: ['stats'], queryFn: () => api<Stats>('/me/stats') });
export const useProgress = () => useQuery({ queryKey: ['progress'], queryFn: () => api<Progress>('/progress') });

/** Refresh XP/progress after an XP-earning action and announce what was earned. */
export function useCelebrate() {
  const qc = useQueryClient();
  const toast = useToast();
  return useCallback(
    (reward: Reward) => {
      qc.invalidateQueries({ queryKey: ['stats'] });
      qc.invalidateQueries({ queryKey: ['progress'] });
      if (reward.xpGained > 0) toast(`+${reward.xpGained} XP`);
      for (const b of reward.newBadges) toast(`Badge unlocked: ${b.title}`, b.description);
    },
    [qc, toast],
  );
}
