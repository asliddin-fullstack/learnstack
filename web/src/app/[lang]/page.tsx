import Link from 'next/link';
import { Logo } from '@/components/Logo';
import { IconArrowRight } from '@/components/Icons';
import { LanguageMenu, SettingsMenu } from '@/components/Settings';
import { localePath, type Locale } from '@/i18n/config';
import { DICTS } from '@/i18n';
import { loadCatalog } from '@/lib/content';
import { byTrack } from '@/lib/tracks';

export default async function Home({ params }: PageProps<'/[lang]'>) {
  const locale = (await params).lang as Locale;
  const t = DICTS[locale];
  const href = (p: string) => localePath(locale, p);
  const courses = loadCatalog(locale);
  const lessons = courses.reduce((n, c) => n + c.lessons.length, 0);
  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-6">
      <header className="flex h-16 items-center justify-between">
        <Logo href={href('/')} />
        <div className="flex items-center gap-2">
          <LanguageMenu />
          <SettingsMenu withTour={false} />
          <Link href={href('/login')} className="btn-ghost min-h-10">{t.nav.signIn}</Link>
        </div>
      </header>

      <main>
      <section className="py-16 md:py-28">
        <div className="font-mono text-xs text-accent">{t.home.stats(courses.length, lessons)}</div>
        <h1 className="mt-5 max-w-3xl text-[2.1rem] leading-[1.1] font-semibold tracking-tight sm:text-4xl md:text-6xl">{t.home.title}</h1>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-2">{t.home.lead}</p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href={href('/learn')} className="btn-primary min-h-11 px-5">{t.home.start}<IconArrowRight width={16} height={16} /></Link>
          <a href="#route" className="btn-ghost min-h-11 px-5">{t.home.seeRoute}</a>
        </div>
        <p className="mt-6 text-sm text-muted">{t.home.languages}</p>
      </section>

      <section className="grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
        {t.home.features.map((f) => (
          <div key={f.title} className="bg-surface p-6">
            <h2 className="font-medium">{f.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{f.body}</p>
          </div>
        ))}
      </section>

      <section id="route" className="py-24">
        <h2 className="label">{t.home.route}</h2>
        {byTrack(courses).map(({ track, courses: group }) => (
          <div key={track} className="mt-10">
            <h3 className="text-sm font-semibold text-ink">{t.common.tracks[track]}</h3>
            <ol className="mt-2 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
              {group.map((c) => (
                <li key={c.slug} className="flex items-baseline gap-4 border-b border-line py-3.5">
                  <span className="font-mono text-xs text-muted">{String(c.n).padStart(2, '0')}</span>
                  <Link href={href(`/learn/${c.slug}`)} className="flex-1 hover:text-accent">{c.title}</Link>
                  <span className="font-mono text-xs text-muted">{c.lessons.length}</span>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </section>
      </main>

      <footer className="flex justify-between border-t border-line py-8 font-mono text-xs text-muted">
        <span>Route Map</span>
        <span className="flex gap-5">
          <Link href={href('/privacy')} className="hover:text-ink">{t.legal.privacyTitle}</Link>
          <Link href={href('/terms')} className="hover:text-ink">{t.legal.termsTitle}</Link>
        </span>
      </footer>
    </div>
  );
}
