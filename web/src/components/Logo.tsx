import Link from 'next/link';

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="Route Map home">
      <span className="grid size-8 place-items-center rounded-lg border border-line-strong bg-surface-2 font-mono text-[13px] font-semibold text-accent">rm</span>
      {!compact && <span className="text-[15px] font-semibold tracking-tight">Route Map</span>}
    </Link>
  );
}
