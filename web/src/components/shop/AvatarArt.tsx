// Original cartoon avatars sold in the shop (ids from content/shop.js). Each is a 64×64 SVG on a round tile.
import type { ReactNode } from 'react';

const eye = (x: number, y: number, r = 3.2) => <><circle cx={x} cy={y} r={r} fill="#16181d" /><circle cx={x + r / 3} cy={y - r / 3} r={r / 3} fill="#fff" /></>;

const ART: Record<string, { bg: string; body: ReactNode }> = {
  'avatar-duck': { bg: '#93b4d6', body: <>
    <ellipse cx="34" cy="46" rx="20" ry="12" fill="#ffd23f" />
    <circle cx="28" cy="28" r="13" fill="#ffd23f" />
    <path d="M13 29c4-4 9-3 10 1-3 3-8 3-10-1z" fill="#ff8a1f" />
    {eye(29, 25)}
    <path d="M44 42c6-2 9 1 8 4" stroke="#e6b400" strokeWidth="2" fill="none" strokeLinecap="round" />
  </> },
  'avatar-coffee': { bg: '#d6a866', body: <>
    <path d="M24 12c-3 4 3 5 0 9M32 10c-3 4 3 5 0 9M40 12c-3 4 3 5 0 9" stroke="#fff8" strokeWidth="2.2" fill="none" strokeLinecap="round" />
    <path d="M45 33h4a7 7 0 0 1 0 14h-4" stroke="#f4efe6" strokeWidth="4" fill="none" />
    <rect x="17" y="25" width="30" height="30" rx="7" fill="#f4efe6" />
    <rect x="17" y="25" width="30" height="7" rx="3" fill="#6b3f22" />
    {eye(26, 40, 2.6)}{eye(38, 40, 2.6)}
    <path d="M27 47q5 4 10 0" stroke="#16181d" strokeWidth="2" fill="none" strokeLinecap="round" />
  </> },
  'avatar-cat': { bg: '#a3abb5', body: <>
    <path d="M16 30 18 12l11 9h6l11-9 2 18z" fill="#f2a65a" />
    <ellipse cx="32" cy="34" rx="17" ry="14" fill="#f2a65a" />
    <path d="M21 14l5 6M43 14l-5 6" stroke="#ffd2b0" strokeWidth="3" strokeLinecap="round" />
    <path d="M26 33q2-3 4 0M34 33q2-3 4 0" stroke="#16181d" strokeWidth="2" fill="none" strokeLinecap="round" />
    <path d="M30 38h4l-2 2z" fill="#e56b6f" />
    <path d="M14 37h9M14 41l9-2M50 37h-9M50 41l-9-2" stroke="#fff" strokeWidth="1.2" />
    <rect x="10" y="49" width="44" height="10" rx="2" fill="#2a2f38" />
    {[13, 20, 27, 34, 41, 48].map((x) => <rect key={x} x={x} y="51.5" width="5" height="5" rx="1" fill="#59606c" />)}
  </> },
  'avatar-ghost': { bg: '#262b36', body: <>
    <path d="M16 54V30a16 16 0 0 1 32 0v24l-5-4-5 4-6-4-6 4-5-4z" fill="#eef1f6" />
    <circle cx="26" cy="30" r="3" fill="#16181d" /><circle cx="38" cy="30" r="3" fill="#16181d" />
    <ellipse cx="32" cy="38" rx="2.6" ry="3.4" fill="#16181d" />
    <text x="32" y="51" textAnchor="middle" fontFamily="monospace" fontWeight="700" fontSize="8" fill="#4a7a63">404</text>
  </> },
  'avatar-bug': { bg: '#7fcf9a', body: <>
    <path d="M26 16l-4-6M38 16l4-6" stroke="#16181d" strokeWidth="2" strokeLinecap="round" />
    <circle cx="32" cy="22" r="8" fill="#16181d" />
    <ellipse cx="32" cy="40" rx="15" ry="16" fill="#e5484d" />
    <path d="M32 25v31" stroke="#16181d" strokeWidth="2" />
    <circle cx="25" cy="36" r="3" fill="#16181d" /><circle cx="39" cy="36" r="3" fill="#16181d" /><circle cx="26" cy="47" r="2.5" fill="#16181d" /><circle cx="38" cy="47" r="2.5" fill="#16181d" />
    <circle cx="29" cy="21" r="1.8" fill="#fff" /><circle cx="35" cy="21" r="1.8" fill="#fff" />
    <path d="M17 34l-6-3M17 42h-7M47 34l6-3M47 42h7" stroke="#16181d" strokeWidth="2" strokeLinecap="round" />
  </> },
  'avatar-potato': { bg: '#b4a6e0', body: <>
    <path d="M14 36c0-14 10-22 20-21s17 9 16 22-9 18-19 17-17-6-17-18z" fill="#c9965b" />
    <circle cx="22" cy="44" r="1.6" fill="#8c6232" /><circle cx="42" cy="22" r="1.4" fill="#8c6232" /><circle cx="44" cy="44" r="1.8" fill="#8c6232" />
    <rect x="19" y="27" width="11" height="8" rx="2" fill="none" stroke="#16181d" strokeWidth="2" />
    <rect x="34" y="27" width="11" height="8" rx="2" fill="none" stroke="#16181d" strokeWidth="2" />
    <path d="M30 31h4" stroke="#16181d" strokeWidth="2" />
    {eye(25, 31, 2)}{eye(40, 31, 2)}
    <path d="M27 43q5 3 10 0" stroke="#16181d" strokeWidth="2" fill="none" strokeLinecap="round" />
    <text x="32" y="58" textAnchor="middle" fontFamily="monospace" fontSize="6" fill="#16181d">8MB RAM</text>
  </> },
  'avatar-llama': { bg: '#e0a3a8', body: <>
    <path d="M22 60V34c0-6 3-10 8-10h6c4 0 6 3 6 7v29z" fill="#f5efe4" />
    <path d="M26 24l-2-9 5 6M38 24l2-9-5 6" fill="#f5efe4" stroke="#f5efe4" strokeWidth="3" strokeLinejoin="round" />
    <ellipse cx="34" cy="38" rx="7" ry="5" fill="#e9dfcf" />
    {eye(28, 30, 2.4)}{eye(39, 30, 2.4)}
    <path d="M32 39l2 1 2-1" stroke="#16181d" strokeWidth="1.6" fill="none" />
    <rect x="42" y="8" width="18" height="11" rx="3" fill="#16181d" />
    <text x="51" y="16" textAnchor="middle" fontFamily="monospace" fontSize="7" fill="#8cc2a8">&gt;_</text>
  </> },
  'avatar-robot': { bg: '#8fa8ff', body: <>
    <path d="M32 8v7" stroke="#2a2f38" strokeWidth="2" /><circle cx="32" cy="7" r="3" fill="#ff6b6b" />
    <rect x="15" y="15" width="34" height="26" rx="6" fill="#d9dee7" />
    <rect x="20" y="20" width="24" height="14" rx="3" fill="#16181d" />
    <circle cx="27" cy="27" r="3" fill="#2fe6ff" /><circle cx="37" cy="27" r="3" fill="#2fe6ff" />
    <rect x="19" y="43" width="26" height="17" rx="4" fill="#c3cad6" />
    <path d="M22 56l4-8 3 5 3-9 3 7 3-6 4 11" stroke="#e5484d" strokeWidth="1.8" fill="none" strokeLinejoin="round" />
  </> },
  'avatar-sweat': { bg: '#f2c36b', body: <>
    <circle cx="32" cy="34" r="20" fill="#ffd93d" />
    <path d="M21 29l6 2M43 29l-6 2" stroke="#16181d" strokeWidth="2.2" strokeLinecap="round" />
    {eye(25, 34, 2.6)}{eye(39, 34, 2.6)}
    <path d="M23 43q9 6 18 0" stroke="#16181d" strokeWidth="2.4" fill="#fff" strokeLinejoin="round" />
    <path d="M48 20c3 4 4 7 1 9-3 1-4-2-1-9z" fill="#5ec8ff" />
    <path d="M10 60c2-6 5-6 5-11 3 3 3 6 5 4 0 4 3 3 3 7z" fill="#ff6d00" />
    <text x="47" y="61" textAnchor="middle" fontFamily="monospace" fontSize="6.5" fontWeight="700" fill="#16181d">FRI</text>
  </> },
  'avatar-frog': { bg: '#6fc2b8', body: <>
    <circle cx="22" cy="22" r="8" fill="#55b86a" /><circle cx="42" cy="22" r="8" fill="#55b86a" />
    <circle cx="22" cy="22" r="5" fill="#fff" /><circle cx="42" cy="22" r="5" fill="#fff" />
    {eye(22, 22, 2.6)}{eye(42, 22, 2.6)}
    <ellipse cx="32" cy="38" rx="20" ry="14" fill="#55b86a" />
    <path d="M20 39q12 9 24 0" stroke="#1f5a2e" strokeWidth="2.2" fill="none" strokeLinecap="round" />
    <circle cx="20" cy="34" r="2" fill="#f58fa0" /><circle cx="44" cy="34" r="2" fill="#f58fa0" />
    <path d="M14 58h36l-4-7H18z" fill="#2a2f38" /><rect x="20" y="47" width="24" height="5" rx="1" fill="#3b4250" />
  </> },
  'avatar-brain': { bg: '#141a3a', body: <>
    <circle cx="32" cy="34" r="22" fill="#7a5cff" opacity="0.25" />
    <circle cx="12" cy="12" r="1" fill="#fff" /><circle cx="52" cy="14" r="1.3" fill="#fff" /><circle cx="50" cy="52" r="1" fill="#fff" /><circle cx="10" cy="48" r="1.2" fill="#fff" />
    <path d="M32 18c-4-4-12-3-13 3-6 1-8 8-4 12-3 5 1 11 7 11 2 4 8 5 10 1 2 4 8 3 10-1 6 0 10-6 7-11 4-4 2-11-4-12-1-6-9-7-13-3z" fill="#ff8fd8" />
    <path d="M32 18v26M24 26c3 1 4 4 2 6M40 26c-3 1-4 4-2 6M22 37c3-1 6 0 6 3M42 37c-3-1-6 0-6 3" stroke="#c44fa0" strokeWidth="1.8" fill="none" strokeLinecap="round" />
    <circle cx="32" cy="31" r="18" fill="none" stroke="#9ff" strokeWidth="1" opacity="0.6" strokeDasharray="2 4" />
  </> },
  'avatar-shades': { bg: '#7fb5ff', body: <>
    <circle cx="32" cy="34" r="20" fill="#ffd93d" />
    <path d="M12 27h40v3h-3v4h-3v3h-9v-3h-3v-4h-4v4h-3v3h-9v-3h-3v-4h-3z" fill="#16181d" />
    <rect x="18" y="30" width="3" height="3" fill="#fff" /><rect x="37" y="30" width="3" height="3" fill="#fff" />
    <path d="M24 44q8 5 16-1" stroke="#16181d" strokeWidth="2.4" fill="none" strokeLinecap="round" />
  </> },
};

/**
 * Avatars that have a rendered 3D portrait in web/public/avatars/<id>.webp (256px).
 * Add an id here when its file lands; until then the cartoon above is shown.
 */
export const RENDERED_AVATARS = new Set(['avatar-duck', 'avatar-ghost', 'avatar-bug']);

export const hasAvatarArt = (id: string | null | undefined): id is string => !!id && (id in ART || RENDERED_AVATARS.has(id));

export function AvatarArt({ id, className = 'size-8' }: { id: string; className?: string }) {
  if (RENDERED_AVATARS.has(id)) {
    // eslint-disable-next-line @next/next/no-img-element -- tiny static file; next/image would add a resize hop for 5 KB
    return <img src={`/avatars/${id}.webp`} alt="" aria-hidden width={256} height={256} loading="lazy" decoding="async"
      className={`rounded-full border border-line-strong bg-surface-2 object-cover ${className}`} />;
  }
  const art = ART[id];
  if (!art) return null;
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={`rounded-full border border-line-strong ${className}`}>
      <defs><clipPath id={`clip-${id}`}><circle cx="32" cy="32" r="32" /></clipPath></defs>
      <g clipPath={`url(#clip-${id})`}><rect width="64" height="64" fill={art.bg} />{art.body}</g>
    </svg>
  );
}
