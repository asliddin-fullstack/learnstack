import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Logo } from '@/components/Logo';
import { LoginButtons } from './LoginButtons';

export const metadata: Metadata = { title: 'Sign in' };

export default function LoginPage() {
  return (
    <div className="grid min-h-dvh place-items-center px-6">
      <div className="w-full max-w-sm">
        <Logo />
        <h1 className="mt-10 text-2xl font-semibold tracking-tight">Sign in to continue</h1>
        <p className="mt-2 text-sm text-muted">Your progress, streak and review cards are saved to your account.</p>
        <div className="card mt-8 p-6">
          <Suspense>
            <LoginButtons />
          </Suspense>
        </div>
        <p className="mt-6 text-xs text-faint">We only read your name, email and profile photo from Google. See the <Link href="/privacy" className="underline underline-offset-2 hover:text-ink">privacy policy</Link> and <Link href="/terms" className="underline underline-offset-2 hover:text-ink">terms</Link>.</p>
      </div>
    </div>
  );
}
