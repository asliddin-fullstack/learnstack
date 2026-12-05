import type { Metadata } from 'next';
import { LegalPage } from '@/components/LegalPage';

export const metadata: Metadata = { title: 'Privacy policy' };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated="5 December 2026">
      <p>Route Map is a free learning app. This page explains what we store about you and why. The short version: only what is needed to save your progress, and nothing is sold or used for advertising.</p>

      <h2>What we collect</h2>
      <ul>
        <li><strong>From Google sign-in:</strong> your name, email address, profile photo and Google account ID. We do not see your Google password and get no access to your Gmail, Drive or anything else.</li>
        <li><strong>Your learning progress:</strong> lessons you complete, code you submit when a task passes, quiz scores, flashcard reviews, XP, streaks, badges, and the dates you were active.</li>
      </ul>

      <h2>How we use it</h2>
      <p>Only to run the app: to sign you in, show your progress, schedule your flashcards and award XP and badges. We do not use analytics, advertising or tracking tools, and we do not sell or share your data.</p>

      <h2>Cookies</h2>
      <p>One cookie, <code>rm_session</code>, keeps you signed in for up to 7 days. It is required for the app to work. There are no tracking or third-party cookies. Code you type into exercises is also kept in your browser&apos;s local storage so a draft is not lost; it never leaves your device until a task passes.</p>

      <h2>Where it is stored</h2>
      <p>Your data is stored in a PostgreSQL database hosted by Supabase in the EU (Frankfurt). The app runs on Render (Frankfurt) and Vercel. These providers process data only to host the service.</p>

      <h2>Your choices</h2>
      <p>You can sign out at any time. To have your account and all of your progress deleted, contact us (below) from the email you signed in with, and we will delete it.</p>
    </LegalPage>
  );
}
