import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Script from 'next/script';
import { Inter, JetBrains_Mono } from 'next/font/google';
import { Providers } from '@/components/Providers';
import { LOCALES, isLocale } from '@/i18n/config';
import { DICTS } from '@/i18n';
import '../globals.css';

const inter = Inter({ subsets: ['latin', 'cyrillic'], variable: '--font-inter' });
const mono = JetBrains_Mono({ subsets: ['latin', 'cyrillic'], variable: '--font-jetbrains' });

export const dynamicParams = false;
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<'/[lang]'>): Promise<Metadata> {
  const { lang } = await params;
  const t = DICTS[isLocale(lang) ? lang : 'en'];
  return {
    title: { default: t.meta.title, template: '%s · Route Map' },
    description: t.meta.description,
    // Google Search Console ownership check (not a secret).
    verification: { google: 'ZFBrb9VmnbzVRBDOIEVQroKKFJhIiT7SenXh5HYvl8Y' },
  };
}

// Runs before first paint so a saved light theme, text size or wide sidebar never flashes the default.
// It also marks Tab navigation (data-kbd) so the focus ring shows for keyboard users only.
const PREFS_SCRIPT = `try{var d=document.documentElement,t=localStorage.getItem('rm:theme')||'dark';if(t==='system')t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';d.dataset.theme=t;var z=localStorage.getItem('rm:size');if(z)d.dataset.size=z;if(localStorage.getItem('rm:sidebar')==='wide')d.dataset.sidebar='wide'}catch(e){}var r=document.documentElement;addEventListener('keydown',function(e){if(e.key==='Tab')r.dataset.kbd=''},true);addEventListener('pointerdown',function(){delete r.dataset.kbd},true)`;

export default async function RootLayout({ children, params }: LayoutProps<'/[lang]'>) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <html lang={lang} data-theme="dark" className={`${inter.variable} ${mono.variable}`} suppressHydrationWarning>
      <body className="min-h-dvh">
        <Script id="prefs" strategy="beforeInteractive">{PREFS_SCRIPT}</Script>
        <Providers locale={lang}>{children}</Providers>
      </body>
    </html>
  );
}
