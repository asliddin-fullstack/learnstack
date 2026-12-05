import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <div className="font-mono text-sm text-muted">404</div>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">This page is not on the route.</h1>
        <Link href="/learn" className="btn-ghost mt-6">Back to dashboard</Link>
      </div>
    </div>
  );
}
