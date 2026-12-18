// Render's free plan puts the API to sleep after 15 minutes without inbound traffic, and waking it takes about a minute.
// The API pings its own public URL every 14 minutes, so it never sits idle long enough to sleep.
// The request goes out and back in through Render's edge, so it counts as traffic.
// It hits /api/health/ready, which also touches the database and keeps Supabase's free project from pausing.
// The URL comes from KEEP_AWAKE_URL, or RENDER_EXTERNAL_URL where Render provides it. Set KEEP_AWAKE=false to turn this off (for example on a paid plan).

export const KEEP_AWAKE_MS = 14 * 60 * 1000;

type Options = {
  url?: string;
  enabled?: boolean;
  intervalMs?: number;
  fetchFn?: typeof fetch;
  log?: (msg: string) => void;
};

export function startKeepAwake({
  url = process.env.KEEP_AWAKE_URL || process.env.RENDER_EXTERNAL_URL,
  enabled = process.env.KEEP_AWAKE !== 'false',
  intervalMs = KEEP_AWAKE_MS,
  fetchFn = fetch,
  log = (msg) => console.warn(msg),
}: Options = {}): (() => void) | null {
  if (!url || !enabled) return null;
  const target = `${url.replace(/\/+$/, '')}/api/health/ready`;

  const timer = setInterval(async () => {
    try {
      const res = await fetchFn(target, { signal: AbortSignal.timeout(30_000) });
      if (!res.ok) log(`keep-awake: ${target} answered ${res.status}`);
    } catch (e) {
      log(`keep-awake: ${target} failed: ${(e as Error).message}`);
    }
  }, intervalMs);
  timer.unref(); // never keeps the process alive on shutdown

  return () => clearInterval(timer);
}
