/** Shown at once while a course page streams in: header lines, then the lesson list. */
export default function CourseLoading() {
  const bar = 'animate-pulse rounded bg-surface';
  return (
    <div className="page-narrow" aria-busy="true">
      <div className={`h-3 w-44 ${bar}`} />
      <div className={`mt-3 h-8 w-1/2 md:h-9 ${bar}`} />
      <div className={`mt-4 h-3 w-64 ${bar}`} />
      <div className="card mt-8 divide-y divide-line">
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} className="flex items-center gap-4 px-5 py-4">
            <div className={`h-3 w-8 ${bar}`} />
            <div className={`h-4 flex-1 ${bar}`} />
            <div className={`h-3 w-12 ${bar}`} />
          </div>
        ))}
      </div>
    </div>
  );
}
