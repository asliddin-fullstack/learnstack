import path from 'node:path';
import type { NextConfig } from 'next';

const monorepoRoot = path.resolve(process.cwd(), '..');

const config: NextConfig = {
  // Same-origin API: the browser only ever talks to this app, so the session cookie is first-party.
  async rewrites() {
    return {
      // English keeps its original URLs (/learn, /login…); pages live under app/[lang], so map them to /en.
      beforeFiles: ['/', '/learn', '/learn/:path*', '/login', '/privacy', '/terms'].map((source) => ({ source, destination: source === '/' ? '/en' : `/en${source}` })),
      afterFiles: [{ source: '/api/:path*', destination: `${process.env.API_URL ?? 'http://localhost:4000'}/api/:path*` }],
      fallback: [],
    };
  },
  async redirects() {
    // One URL per page: /en/... is the internal path, the public one has no prefix.
    return [
      // The old Vercel address moved to the real domain.
      { source: '/:path*', has: [{ type: 'host', value: 'learnstack-three.vercel.app' }], destination: 'https://learnstack.uz/:path*', permanent: true },
      { source: '/en', destination: '/', permanent: false },
      { source: '/en/:path*', destination: '/:path*', permanent: false },
      // Lessons that moved to another course keep their old links working.
      { source: '/learn/html/how-it-works', destination: '/learn/cs-fundamentals/how-it-works', permanent: true },
      { source: '/:lang(ru|uz)/learn/html/how-it-works', destination: '/:lang/learn/cs-fundamentals/how-it-works', permanent: true },
    ];
  },
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'X-Frame-Options', value: 'DENY' },
        // Google Identity Services popup needs to talk back to this window.
        { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
      ],
    }];
  },
  experimental: { globalNotFound: true },
  transpilePackages: ['@learnstack/content'],
  outputFileTracingRoot: monorepoRoot,
  turbopack: { root: monorepoRoot },
};

export default config;
