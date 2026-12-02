export interface Segment {
  key: string;
  label: string;
  value: number;
  /** A CSS colour for the part. */
  color: string;
}

/**
 * One whole split into parts: a tall bar with each part's share printed inside when it fits,
 * and a legend that names the parts in the same order.
 */
export function SegmentedBar({ segments, title }: { segments: readonly Segment[]; title: string }) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  const visible = segments.filter((segment) => segment.value > 0);

  return (
    <figure className="grid gap-3">
      <div
        role="img"
        aria-label={`${title}: ${segments.map((s) => `${s.label} ${s.value}`).join(", ")}`}
        className="flex h-7 gap-[2px]"
      >
        {total === 0 ? (
          <span className="flex-1 rounded-[4px] bg-muted" />
        ) : (
          visible.map((segment) => {
            const share = segment.value / total;
            return (
              <span
                key={segment.key}
                className="flex min-w-0 items-center rounded-[4px] px-2 text-xs font-semibold text-white"
                style={{ flexGrow: segment.value, background: segment.color }}
              >
                {share >= 0.12 ? `${Math.round(share * 100)}%` : ""}
              </span>
            );
          })
        )}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {segments.map((segment) => (
          <li key={segment.key} className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full" style={{ background: segment.color }} />
            <span className="text-muted-foreground">{segment.label}</span>
            <span className="font-medium tabular-nums">{segment.value}</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
