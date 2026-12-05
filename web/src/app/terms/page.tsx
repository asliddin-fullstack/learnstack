import type { Metadata } from 'next';
import { LegalPage } from '@/components/LegalPage';

export const metadata: Metadata = { title: 'Terms of service' };

export default function TermsPage() {
  return (
    <LegalPage title="Terms of service" updated="5 December 2026">
      <p>By using Route Map you agree to these terms.</p>

      <h2>The service</h2>
      <p>Route Map is a free educational app for learning web development. We may change, add or remove lessons and features, and we may pause or end the service. It is provided &quot;as is&quot;, without guarantees that it will always be available or free of mistakes.</p>

      <h2>Your account</h2>
      <p>You sign in with your Google account and are responsible for activity under it. Please use the app for learning: do not try to break it, overload it, get around its limits, or access other people&apos;s data. We may suspend accounts that do.</p>

      <h2>Your code</h2>
      <p>Code you write in exercises is yours. Exercises run only in your own browser. You give us permission to store the code you submit so we can show your progress.</p>

      <h2>Lesson content</h2>
      <p>Lessons, exercises and other content are provided for your personal learning.</p>

      <h2>Privacy</h2>
      <p>How we handle your data is described in the <a href="/privacy">privacy policy</a>.</p>
    </LegalPage>
  );
}
