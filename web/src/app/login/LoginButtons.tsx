'use client';
import { GoogleLogin } from '@react-oauth/google';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/api';

export function LoginButtons() {
  const router = useRouter();
  const params = useSearchParams();
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Only allow same-site relative redirects.
  const next = params.get('next');
  const target = next && next.startsWith('/') && !next.startsWith('//') ? next : '/learn';

  async function finish(path: string, body: unknown) {
    setBusy(true);
    setError(null);
    try {
      await api(path, { body });
      qc.clear();
      router.replace(target);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  const hasGoogle = Boolean(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID);
  const devLogin = process.env.NEXT_PUBLIC_DEV_LOGIN === 'true';

  return (
    <div className="flex flex-col items-stretch gap-3">
      {hasGoogle ? (
        <div className="flex justify-center" style={{ colorScheme: 'light' }}>
          {/* Google's button is an iframe; under our dark color-scheme browsers paint it on a white box. */}
          <GoogleLogin
            onSuccess={(r) => (r.credential ? finish('/auth/google', { credential: r.credential }) : setError('Google did not return a credential'))}
            onError={() => setError('Google sign-in was cancelled or failed')}
            theme="filled_black" shape="rectangular" text="continue_with" width="300"
            // Browser-native account dialog (Chrome/Edge) instead of a popup window, so popup blockers can't stop it.
            use_fedcm_for_button
          />
        </div>
      ) : (
        <p className="text-sm text-danger">Google sign-in is not configured (NEXT_PUBLIC_GOOGLE_CLIENT_ID is missing).</p>
      )}
      {devLogin && (
        <button className="btn-ghost" disabled={busy} onClick={() => finish('/auth/dev', { name: 'Dev Learner' })}>
          Dev login (local only)
        </button>
      )}
      {busy && <p className="text-center text-xs text-muted">Signing you in…</p>}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </div>
  );
}
