import Link from 'next/link';
import { Logo } from '@/components/Logo';
import { IconArrowRight } from '@/components/Icons';
import { loadCatalog } from '@/lib/content';

const FEATURES = [
  { title: 'Plain explanations', body: 'Every idea explained in everyday words first, then in code — no jargon without a definition.' },
  { title: 'Real-life examples', body: 'A box model is a framed photo. A promise is a restaurant buzzer. Analogies that make concepts stick.' },
  { title: 'Code in the browser', body: 'Edit HTML, CSS and JavaScript next to a live preview. Automatic checks tell you exactly what is missing.' },
  { title: 'Spaced review', body: 'Flashcards come back right before you would forget them, so what you learn stays learned.' },
];

export default function Home() {
  const courses = loadCatalog();
  const lessons = courses.reduce((n, c) => n + c.lessons.length, 0);
  return (
    <div className="mx-auto max-w-6xl px-6">
      <header className="flex h-16 items-center justify-between">
        <Logo />
        <Link href="/login" className="text-sm text-ink-2 hover:text-ink">Sign in</Link>
      </header>

      <section className="py-20 md:py-28">
        <div className="font-mono text-xs text-accent">{courses.length} courses · {lessons} lessons · HTML → system design</div>
        <h1 className="mt-5 max-w-3xl text-4xl leading-[1.1] font-semibold tracking-tight md:text-6xl">
          Learn full-stack development, one clear lesson at a time.
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-2">
          A structured route from your first HTML tag to production systems — with explanations you can follow, examples from real life and exercises you run in the browser.
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/learn" className="btn-primary px-5 py-2.5">Start learning<IconArrowRight width={16} height={16} /></Link>
          <a href="#route" className="btn-ghost px-5 py-2.5">See the route</a>
        </div>
      </section>

      <section className="grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map((f) => (
          <div key={f.title} className="bg-surface p-6">
            <h2 className="font-medium">{f.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{f.body}</p>
          </div>
        ))}
      </section>

      <section id="route" className="py-24">
        <h2 className="label">The route</h2>
        <ol className="mt-6 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((c) => (
            <li key={c.slug} className="flex items-baseline gap-4 border-b border-line py-3.5">
              <span className="font-mono text-xs text-faint">{String(c.n).padStart(2, '0')}</span>
              <span className="flex-1">{c.title}</span>
              <span className="font-mono text-xs text-muted">{c.lessons.length}</span>
            </li>
          ))}
        </ol>
      </section>

      <footer className="flex justify-between border-t border-line py-8 font-mono text-xs text-faint">
        <span>Route Map</span>
        <span className="flex gap-5"><Link href="/privacy" className="hover:text-ink">Privacy</Link><Link href="/terms" className="hover:text-ink">Terms</Link></span>
      </footer>
    </div>
  );
}
