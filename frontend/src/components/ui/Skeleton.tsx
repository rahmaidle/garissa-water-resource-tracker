// Generic shimmering placeholders used while data loads. Compose these instead of
// showing plain "Loading..." text, so loading states preview the shape of the content.

export function SkeletonText({ width = 'w-full', className = '' }: { width?: string; className?: string }) {
  return <div className={`skeleton h-4 ${width} ${className}`} />;
}

export function SkeletonCircle({ size = 'h-10 w-10' }: { size?: string }) {
  return <div className={`skeleton rounded-full ${size}`} />;
}

export function SkeletonCard() {
  return (
    <div className="card p-5 space-y-3">
      <div className="flex items-center gap-3">
        <SkeletonCircle size="h-11 w-11" />
        <div className="flex-1 space-y-2">
          <SkeletonText width="w-2/3" />
          <SkeletonText width="w-1/3" />
        </div>
      </div>
    </div>
  );
}

export function SkeletonStatCard() {
  return (
    <div className="card p-5 flex items-center gap-4">
      <div className="skeleton h-11 w-11 rounded-lg shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="skeleton h-6 w-16" />
        <SkeletonText width="w-24" />
      </div>
    </div>
  );
}

export function SkeletonTableRows({ rows = 5, columns = 5 }: { rows?: number; columns?: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r} className="border-b border-surface-100 last:border-0">
          {Array.from({ length: columns }).map((_, c) => (
            <td key={c} className="px-4 py-3">
              <SkeletonText width={c === 0 ? 'w-32' : 'w-20'} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}