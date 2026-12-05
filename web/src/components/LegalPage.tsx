import { localePath, type Locale } from '@/i18n/config';
import { DICTS } from '@/i18n';
import { Logo } from './Logo';

const contact = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

/** Shared frame for /privacy and /terms: [heading, paragraph] pairs from the dictionary. */
export function LegalPage({ locale, title, sections }: { locale: Locale; title: string; sections: [string, string][] }) {
  const t = DICTS[locale].legal;
  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <Logo href={localePath(locale, '/')} />
      <h1 className="mt-12 text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 font-mono text-xs text-faint">{t.updated(t.date)}</p>
      <div className="prose-lesson mt-8">
        {sections.map(([h, p], i) => (
          <section key={i}>
            {h && <h2>{h}</h2>}
            <p className={h ? 'mt-3' : ''}>{p}</p>
          </section>
        ))}
        <h2>{t.contact}</h2>
        <p>{contact ? <>{t.contactLead} <a href={`mailto:${contact}`}>{contact}</a>.</> : t.contactFallback}</p>
      </div>
    </div>
  );
}
