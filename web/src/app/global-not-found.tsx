import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin', 'cyrillic'], variable: '--font-inter' });

export const metadata: Metadata = { title: '404 · Route Map' };

// Unmatched URLs have no locale; offer all three.
export default function GlobalNotFound() {
  return (
    <html lang="en" data-theme="dark" className={inter.variable}>
      <body className="grid min-h-dvh place-items-center px-6 text-center">
        <div>
          <div className="font-mono text-sm text-muted">404</div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">This page is not on the route.</h1>
          <div className="mt-6 flex justify-center gap-3">
            <a href="/learn" className="btn-ghost">Dashboard</a>
            <a href="/ru/learn" className="btn-ghost">Главная</a>
            <a href="/uz/learn" className="btn-ghost">Bosh sahifa</a>
          </div>
        </div>
      </body>
    </html>
  );
}
