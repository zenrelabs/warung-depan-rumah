"use client";

type HBarListItem = {
  label: string;
  value: number;
  unit?: string;
};

type HBarListProps = {
  items: HBarListItem[];
  emptyText?: string;
  ariaLabel?: string;
};

export default function HBarList({
  items,
  emptyText = "Belum ada data penjualan.",
  ariaLabel,
}: HBarListProps) {
  const positiveItems = items.filter((it) => it.value > 0);
  if (positiveItems.length === 0) {
    return (
      <p
        role="img"
        aria-label={ariaLabel ? `${ariaLabel}, belum ada data` : "Belum ada data"}
        className="py-2 text-xs text-[var(--walnut-soft)]"
      >
        {emptyText}
      </p>
    );
  }

  const maxValue = Math.max(1, ...items.map((it) => it.value));
  const topItem = positiveItems.reduce((best, it) =>
    it.value > best.value ? it : best
  );
  const resolvedAriaLabel =
    ariaLabel ??
    `Peringkat item, tertinggi ${topItem.label} (${topItem.value} ${topItem.unit ?? "terjual"})`;

  return (
    <div className="space-y-3" role="img" aria-label={resolvedAriaLabel}>
      {items.map((item, idx) => {
        const pct = Math.max(4, (item.value / maxValue) * 100);
        return (
          <div key={item.label} className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="min-w-0 break-words font-medium text-[var(--walnut)]">
                <span className="font-sans tabular-nums text-xs text-[var(--walnut-soft)] mr-1.5">
                  {idx + 1}.
                </span>
                {item.label}
              </span>
              <span className="shrink-0 font-sans tabular-nums text-xs text-[var(--walnut-soft)]">
                {item.value} {item.unit ?? "terjual"}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--cream-alt)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--forest)]"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
