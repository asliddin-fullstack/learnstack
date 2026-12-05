import type { Request } from 'express';

const DAY = 86_400_000;
const iso = (d: Date) => d.toISOString().slice(0, 10);

/**
 * The learner's local calendar day, so streaks follow their midnight, not the server's.
 * Taken from the X-Local-Date header; ignored unless within one day of UTC today (no streak time travel).
 */
export function localDate(req: Request, now = new Date()): string {
  const header = req.get('x-local-date');
  if (header && /^\d{4}-\d{2}-\d{2}$/.test(header)) {
    const diff = Math.abs(Date.parse(header + 'T00:00:00Z') - Date.parse(iso(now) + 'T00:00:00Z'));
    if (diff <= DAY) return header;
  }
  return iso(now);
}

export function addDays(date: string, days: number): string {
  return iso(new Date(Date.parse(date + 'T00:00:00Z') + days * DAY));
}
