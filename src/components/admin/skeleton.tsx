/** Placeholder cards shown while admin data streams in. */
export function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading" className="space-y-3">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="h-24 animate-pulse rounded-lg border border-border bg-surface-2" />
      ))}
    </div>
  );
}
