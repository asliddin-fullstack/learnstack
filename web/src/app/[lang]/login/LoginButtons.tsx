'use client';
import { GoogleLogin } from '@react-oauth/google';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { errorText, useI18n } from '@/i18n/I18nProvider';
import { api } from '@/lib/api';

export function LoginButtons() {
  const { t, href, locale } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [slow, setSlow] = useState(false);
  // The free API host sleeps when idle; say so instead of looking frozen.
  useEffect(() => {
    if (!busy) return setSlow(false);
    const id = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(id);
  }, [busy]);

  // Only allow same-site relative redirects.
  const next = params.get('next');
  const target = next && next.startsWith('/') && !next.startsWith('//') ? next : href('/learn');

  async function finish(path: string, body: unknown) {
    setBusy(true);
    setError(null);
    try {
      await api(path, { body });
      qc.clear();
      router.replace(target);
    } catch (e) {
      setError(errorText(t, e));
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
            onSuccess={(r) => (r.credential ? finish('/auth/google', { credential: r.credential }) : setError(t.login.noCredential))}
            onError={() => setError(t.login.cancelled)}
            theme="filled_black" shape="rectangular" text="continue_with" width="300" {...{ locale }} // GSI supports it; the type definitions do not list it
            // Browser-native account dialog (Chrome/Edge) instead of a popup window, so popup blockers can't stop it.
            use_fedcm_for_button
          />
        </div>
      ) : (
        <p className="text-sm text-danger">{t.login.googleMissing}</p>
      )}
      {devLogin && (
        <button className="btn-ghost" disabled={busy} onClick={() => finish('/auth/dev', { name: 'Dev Learner' })}>
          {t.login.dev}
        </button>
      )}
      {busy && <p className="text-center text-xs text-muted">{slow ? t.login.slow : t.login.signingIn}</p>}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </div>
  );
}
