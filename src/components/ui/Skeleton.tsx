/** Gray placeholder blocks shown while a page loads, so content doesn't jump in. */
export function SkeletonRows({ rows = 3, className = 'h-16' }: { rows?: number; className?: string }) {
  return (
    <div className="space-y-2" role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className={`animate-pulse rounded-2xl border border-line bg-surface ${className}`} />
      ))}
    </div>
  );
}

/** Placeholder for a whole page: the small label, the heading, then rows. */
export function PageSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-2">
        <div className="h-3 w-32 animate-pulse rounded-full bg-line" />
        <div className="h-8 w-48 animate-pulse rounded-full bg-line" />
      </div>
      <SkeletonRows rows={rows} />
    </div>
  );
}
