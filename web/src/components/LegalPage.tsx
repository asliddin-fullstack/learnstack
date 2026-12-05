import type { ReactNode } from 'react';
import { Logo } from './Logo';

const contact = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

/** Shared frame for /privacy and /terms. */
export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <Logo />
      <h1 className="mt-12 text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 font-mono text-xs text-faint">Last updated {updated}</p>
      <div className="prose-lesson mt-8">
        {children}
        <h2>Contact</h2>
        <p>
          {contact
            ? <>Questions or requests: <a href={`mailto:${contact}`}>{contact}</a>.</>
            : <>Questions or requests: use the support email shown on the Google sign-in screen.</>}
        </p>
      </div>
    </div>
  );
}
