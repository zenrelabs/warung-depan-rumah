"use client";

import FitText from "@/components/laporan/FitText";

export type DonutDatum = {
  label: string;
  value: number;
  color: string;
};

type DonutChartProps = {
  data: DonutDatum[];
  centerLabel?: string;
  centerValue: string;
  ariaLabel: string;
  formatValue?: (v: number) => string;
};

export default function DonutChart({
  data,
  centerLabel,
  centerValue,
  ariaLabel,
  formatValue = (v) => "Rp " + Math.round(v).toLocaleString("id-ID"),
}: DonutChartProps) {
  const size = 160;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 58;
  const strokeWidth = 20;
  const circumference = 2 * Math.PI * radius;

  const positiveData = data.filter((d) => d.value > 0);
  const total = positiveData.reduce((sum, d) => sum + d.value, 0);

  if (total <= 0) {
    return (
      <div className="flex flex-col md:flex-row items-center gap-4 md:gap-6">
        <div className="relative w-40 h-40 shrink-0 flex items-center justify-center">
          <svg
            viewBox={`0 0 ${size} ${size}`}
            className="w-full h-full"
            role="img"
            aria-label={`${ariaLabel}: Belum ada data`}
          >
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke="var(--line)"
              strokeWidth={strokeWidth}
            />
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-5 text-center">
            <span className="text-xs font-medium text-[var(--walnut-soft)]">
              Belum ada data
            </span>
          </div>
        </div>
      </div>
    );
  }

  let runningOffset = 0;
  const segments = positiveData.map((d) => {
    const length = (d.value / total) * circumference;
    const offset = runningOffset;
    runningOffset += length;
    return { ...d, length, offset };
  });

  return (
    <div className="flex flex-col md:flex-row md:items-center gap-4 md:gap-6">
      <div className="relative w-40 h-40 shrink-0 self-center md:self-auto">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="w-full h-full"
          role="img"
          aria-label={ariaLabel}
        >
          <g transform={`rotate(-90 ${cx} ${cy})`}>
            {segments.map((seg) => (
              <circle
                key={seg.label}
                cx={cx}
                cy={cy}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={strokeWidth}
                strokeDasharray={`${seg.length} ${circumference - seg.length}`}
                strokeDashoffset={-seg.offset}
              >
                <title>
                  {seg.label}: {formatValue(seg.value)} (
                  {Math.round((seg.value / total) * 100)}%)
                </title>
              </circle>
            ))}
          </g>
        </svg>
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="w-[58%] min-w-0 flex flex-col items-center justify-center text-center">
            {centerLabel && (
              <span className="text-[0.6875rem] uppercase tracking-wide text-[var(--walnut-soft)]">
                {centerLabel}
              </span>
            )}
            <FitText className="font-sans tabular-nums text-xs font-bold text-[var(--forest-dark)] leading-tight text-center">
              {centerValue}
            </FitText>
          </div>
        </div>
      </div>

      <div className="flex-1 min-w-0 w-full divide-y divide-[var(--line)]">
        {positiveData.map((d) => {
          const pct = Math.round((d.value / total) * 100);
          return (
            <div
              key={d.label}
              className="flex items-center justify-between gap-3 py-2 text-sm min-w-0"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: d.color }}
                />
                <span className="min-w-0 break-words font-medium text-[var(--walnut)]">
                  {d.label}
                </span>
              </div>
              <div className="shrink-0 text-right font-sans tabular-nums text-xs flex flex-wrap items-baseline justify-end gap-x-2">
                <span className="font-semibold text-[var(--walnut)]">
                  {formatValue(d.value)}
                </span>
                <span className="text-[var(--walnut-soft)]">{pct}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
