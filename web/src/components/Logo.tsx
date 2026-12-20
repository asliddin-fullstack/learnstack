import Link from 'next/link';

/** The route mark: a line from a hollow start stop, through a waypoint, to the destination. Same drawing as app/icon.svg. */
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="0.5" y="0.5" width="31" height="31" rx="8" fill="#14171c" stroke="#2e343d" />
      <path d="M9.5 22.5V18.5Q9.5 15.5 12.5 15.5H19.5Q22.5 15.5 22.5 12.5V9.5" fill="none" stroke="#8cc2a8" strokeWidth="2" strokeLinecap="round" />
      <circle cx="9.5" cy="23" r="2.5" fill="#14171c" stroke="#e6e8eb" strokeWidth="1.75" />
      <circle cx="16" cy="15.5" r="1.6" fill="#e6e8eb" />
      <circle cx="22.5" cy="9" r="3" fill="#8cc2a8" />
    </svg>
  );
}

export function Logo({ compact = false, href = '/' }: { compact?: boolean; href?: string }) {
  return (
    <Link href={href} className="tap flex items-center gap-2.5" aria-label="Route Map home">
      <LogoMark />
      {!compact && <span className="text-[15px] font-semibold tracking-tight">Route Map</span>}
    </Link>
  );
}
