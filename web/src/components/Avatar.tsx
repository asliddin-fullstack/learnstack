import type { User } from '@/lib/api';

// Initials colours; mid-tone so dark text reads well in both themes. Keys match AVATAR_COLORS in api/src/routes/auth.ts.
export const AVATAR_COLORS = { sage: '#8cc2a8', sky: '#93b4d6', amber: '#d6a866', rose: '#e0a3a8', violet: '#b4a6e0', slate: '#a3abb5' } as const;
export type AvatarColor = keyof typeof AVATAR_COLORS;

export function Avatar({ user, className = 'size-8 text-xs' }: { user: Pick<User, 'name' | 'avatarUrl' | 'avatarColor'>; className?: string }) {
  if (user.avatarUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={user.avatarUrl} alt="" referrerPolicy="no-referrer" className={`rounded-full border border-line-strong object-cover ${className}`} />;
  }
  const bg = AVATAR_COLORS[(user.avatarColor ?? '') as AvatarColor];
  return (
    <span aria-hidden className={`grid place-items-center rounded-full border border-line-strong font-semibold ${bg ? 'text-[#0c1511]' : 'bg-surface-2'} ${className}`}
      style={bg ? { background: bg } : undefined}>
      {user.name.trim()[0]?.toUpperCase()}
    </span>
  );
}
