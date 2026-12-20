/** Shown at once while the next lesson streams in: same frame and rhythm as the lesson page. */
export default function LessonLoading() {
  const bar = 'animate-pulse rounded bg-surface';
  return (
    <div className="page-narrow" aria-busy="true">
      <div className="flex items-center justify-between gap-3">
        <div className={`h-4 w-32 ${bar}`} />
        <div className={`h-10 w-40 rounded-lg ${bar}`} />
      </div>
      <div className={`mt-4 h-9 w-3/4 md:h-12 ${bar}`} />
      <div className={`mt-4 h-5 w-full ${bar}`} />
      <div className={`mt-2 h-5 w-2/3 ${bar}`} />
      <div className={`mt-5 h-3 w-40 ${bar}`} />
      <div className="mt-10 space-y-3">
        {['w-full', 'w-11/12', 'w-full', 'w-4/5', 'w-full', 'w-3/5'].map((w, i) => <div key={i} className={`h-4 ${w} ${bar}`} />)}
      </div>
      <div className={`mt-8 h-40 rounded-xl ${bar}`} />
    </div>
  );
}
