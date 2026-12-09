export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

function localDate() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method: init.method ?? (init.body === undefined ? 'GET' : 'POST'),
    // X-Lang: the API returns flashcards and quiz explanations in the page language (<html lang>).
    headers: { 'Content-Type': 'application/json', 'X-Local-Date': localDate(), 'X-Lang': document.documentElement.lang || 'en' },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    credentials: 'same-origin',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error ?? `Request failed (${res.status})`);
  return data as T;
}

export interface User { id: string; name: string; email: string; avatarUrl: string | null; photoUrl: string | null; avatarColor: string | null; bio: string; isAdmin?: boolean; coins?: number; equipped?: Equipped }
/** Equipped shop item ids (content/shop.js), one per slot. */
export interface Equipped { avatar: string | null; frame: string | null; background: string | null; title: string | null }
export interface Badge { key: string; title: string; description: string; earnedAt?: string | null }
export interface Reward { xpGained: number; newBadges: Badge[] }
export interface Stats {
  xp: number; coins: number; level: number; floor: number; next: number;
  streak: number; longestStreak: number; activeToday: boolean;
  cardsReviewed: number; lessonsCompleted: number; dueCards: number;
  activity: { date: string; xp: number }[];
  badges: Badge[];
}
export interface Progress {
  lessons: string[];
  tasks: string[];
  quizzes: Record<string, { bestScore: number; total: number }>;
}
