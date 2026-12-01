"use client";

import { buatTickSumbu } from "@/lib/laporan";

export type BarSeriesItem = {
  label: string;
  values: number[];
  tooltip?: string;
};

export type BarSeriesMeta = {
  name: string;
  color: string;
};

type BarChartProps = {
  items: BarSeriesItem[];
  series: BarSeriesMeta[];
  highlightIndex?: number;
  highlightColor?: string;
  ariaLabel: string;
  formatValue?: (v: number) => string;
  showValueLabels?: boolean;
  onBarClick?: (index: number) => void;
  integerTicks?: boolean;
  emptyText?: string;
};

function formatSingkat(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (abs === 0) return "0";
  if (abs >= 1_000_000) {
    const jt = (abs / 1_000_000).toFixed(1).replace(/\.0$/, "").replace(".", ",");
    return `${sign}${jt}jt`;
  }
  if (abs >= 1_000) {
    return `${sign}${Math.round(abs / 1_000)}k`;
  }
  if (abs > 0 && abs < 1) {
    return `${sign}${Number(abs.toFixed(2))}`;
  }
  return String(Math.round(n));
}

function hitungGridSumbu(
  rawMax: number,
  rawMin: number,
  integerTicks: boolean
): { maxVal: number; minVal: number; gridValues: number[] } {
  if (rawMin >= 0) {
    const ticks = buatTickSumbu(rawMax, integerTicks);
    const maxVal = ticks[ticks.length - 1] || 1;
    return { maxVal, minVal: 0, gridValues: [...ticks].reverse() };
  }

  if (rawMax <= 0) {
    const negTicks = buatTickSumbu(Math.abs(rawMin), integerTicks);
    const minVal = -(negTicks[negTicks.length - 1] || 1);
    return {
      maxVal: 0,
      minVal,
      gridValues: negTicks.map((t) => (t === 0 ? 0 : -t)),
    };
  }

  let probe = rawMax + Math.abs(rawMin);
  let step = 1;
  for (let attempt = 0; attempt < 6; attempt++) {
    const spanTicks = buatTickSumbu(probe, integerTicks);
    step = spanTicks.length > 1 ? spanTicks[1] - spanTicks[0] : 1;
    const posSteps = Math.ceil(rawMax / step);
    const negSteps = Math.ceil(Math.abs(rawMin) / step);
    if (posSteps + negSteps <= 4) {
      const grid: number[] = [];
      for (let i = posSteps; i >= 1; i--) grid.push(Number((i * step).toPrecision(12)));
      grid.push(0);
      for (let i = 1; i <= negSteps; i++) grid.push(-Number((i * step).toPrecision(12)));
      return {
        maxVal: grid[0],
        minVal: grid[grid.length - 1],
        gridValues: grid,
      };
    }
    probe = step * 5;
  }

  return {
    maxVal: rawMax,
    minVal: rawMin,
    gridValues: [rawMax, 0, rawMin],
  };
}

export default function BarChart({
  items,
  series,
  highlightIndex,
  highlightColor = "var(--rust)",
  ariaLabel,
  formatValue,
  showValueLabels = true,
  onBarClick,
  integerTicks = false,
  emptyText = "Belum ada data",
}: BarChartProps) {
  const allValues = items.flatMap((it) => it.values);
  const hasData = items.length > 0 && series.length > 0 && allValues.some((v) => v !== 0);

  if (!hasData) {
    return (
      <p
        role="img"
        aria-label={`${ariaLabel}, belum ada data`}
        className="py-3 text-xs text-[var(--walnut-soft)]"
      >
        {emptyText}
      </p>
    );
  }

  const width = 360;
  const height = 190;
  const padLeft = 48;
  const padRight = 14;
  const padTop = 22;
  const padBottom = 28;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const rawMax = Math.max(0, ...allValues);
  const rawMin = Math.min(0, ...allValues);
  const { maxVal, minVal, gridValues } = hitungGridSumbu(rawMax, rawMin, integerTicks);
  const range = maxVal - minVal || 1;
  const zeroY = padTop + (maxVal / range) * plotH;

  const count = items.length || 1;
  const groupW = plotW / count;
  const seriesCount = Math.max(1, series.length);
  const groupInnerW = groupW * (seriesCount > 1 ? 0.78 : 0.68);
  const gapBetweenBars = seriesCount > 1 ? 2 : 0;
  const barW = Math.max(
    2,
    (groupInnerW - gapBetweenBars * (seriesCount - 1)) / seriesCount
  );

  const maxLabelChars = items.reduce((m, it) => Math.max(m, it.label.length), 1);
  const estLabelW = Math.max(26, maxLabelChars * 6.8 + 6);
  const labelStep = Math.max(1, Math.ceil((estLabelW * count) / plotW));

  function shouldShowXLabel(idx: number) {
    if (labelStep <= 1) return true;
    if (idx === 0 || idx === count - 1) return true;
    if (idx % labelStep !== 0) return false;
    return count - 1 - idx >= Math.max(2, labelStep);
  }

  let bestItemIdx = -1;
  let bestItemVal = 0;
  items.forEach((it, idx) => {
    const v = it.values[0] ?? 0;
    if (v > bestItemVal) {
      bestItemVal = v;
      bestItemIdx = idx;
    }
  });

  const isNarrowSpace = seriesCount > 1 || groupW < 52;
  const hasHighlight =
    highlightIndex !== undefined && highlightIndex >= 0 && highlightIndex < count;
  const showBestAlongsideHighlight =
    !hasHighlight ||
    bestItemIdx === highlightIndex ||
    Math.abs(bestItemIdx - (highlightIndex ?? 0)) * groupW >= 36;

  function shouldShowValueLabel(itemIdx: number, seriesIdx: number): boolean {
    if (!showValueLabels) return false;
    if (!isNarrowSpace) return true;
    if (seriesIdx !== 0) return false;
    if (hasHighlight && itemIdx === highlightIndex) return true;
    return itemIdx === bestItemIdx && showBestAlongsideHighlight;
  }

  const fmtTooltip = formatValue ?? ((v: number) => String(Math.round(v)));

  return (
    <div className="hp-grafik space-y-2">
      {series.length > 1 && (
        <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--walnut-soft)]">
          {series.map((s) => (
            <div key={s.name} className="flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: s.color }}
              />
              <span>{s.name}</span>
            </div>
          ))}
        </div>
      )}

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto md:max-h-[300px] block"
        role="img"
        aria-label={ariaLabel}
      >
        {gridValues.map((gv, gi) => {
          const y = padTop + ((maxVal - gv) / range) * plotH;
          const isZero = Math.abs(gv) < 1e-6;
          return (
            <g key={gi}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={y}
                y2={y}
                stroke="var(--line)"
                strokeWidth={isZero ? 1.25 : 0.75}
                strokeDasharray={isZero ? undefined : "3 3"}
              />
              <text
                x={padLeft - 6}
                y={y + 4}
                textAnchor="end"
                fontSize={13}
                fill="var(--walnut-soft)"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {formatSingkat(gv)}
              </text>
            </g>
          );
        })}

        {items.map((item, idx) => {
          const groupCenter = padLeft + idx * groupW + groupW / 2;
          const totalGroupW =
            barW * seriesCount + gapBetweenBars * (seriesCount - 1);
          const groupStartX = groupCenter - totalGroupW / 2;
          const isHighlighted = highlightIndex === idx;
          const clickableProps = onBarClick
            ? {
                role: "button" as const,
                tabIndex: 0,
                "aria-label":
                  item.tooltip ?? `${item.label}: ${fmtTooltip(item.values[0] ?? 0)}`,
                onClick: () => onBarClick(idx),
                onKeyDown: (e: React.KeyboardEvent<SVGGElement>) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onBarClick(idx);
                  }
                },
                style: { cursor: "pointer" },
              }
            : {};

          return (
            <g key={`${item.label}-${idx}`} {...clickableProps}>
              {onBarClick && (
                <rect
                  x={groupStartX}
                  y={padTop}
                  width={Math.max(groupInnerW, 12)}
                  height={plotH}
                  fill="transparent"
                />
              )}
              {series.map((s, si) => {
                const val = item.values[si] ?? 0;
                const valY = padTop + ((maxVal - val) / range) * plotH;
                const rawH = Math.abs(zeroY - valY);
                const barH = val === 0 ? 0 : Math.max(2, rawH);
                const y = val >= 0 ? zeroY - barH : zeroY;
                const x = groupStartX + si * (barW + gapBetweenBars);
                const rx = Math.min(3, barW / 2, barH / 2);
                const fill =
                  val < 0
                    ? "var(--red)"
                    : isHighlighted && seriesCount === 1
                      ? highlightColor
                      : s.color;

                return (
                  <g key={s.name}>
                    <title>
                      {item.tooltip
                        ? item.tooltip
                        : series.length > 1
                          ? `${item.label} · ${s.name}: ${fmtTooltip(val)}`
                          : `${item.label}: ${fmtTooltip(val)}`}
                    </title>
                    {barH > 0 && (
                      <rect
                        x={x}
                        y={y}
                        width={barW}
                        height={barH}
                        rx={rx}
                        ry={rx}
                        fill={fill}
                      />
                    )}
                    {shouldShowValueLabel(idx, si) && val !== 0 && (
                      <text
                        x={x + barW / 2}
                        y={val >= 0 ? y - 5 : y + barH + 12}
                        textAnchor="middle"
                        fontSize={12.5}
                        fontWeight={isHighlighted || idx === bestItemIdx ? 600 : 400}
                        fill="var(--walnut-soft)"
                        style={{ fontFamily: "var(--font-mono)" }}
                      >
                        {formatSingkat(val)}
                      </text>
                    )}
                  </g>
                );
              })}

              {shouldShowXLabel(idx) && (
                <text
                  x={groupCenter}
                  y={height - 7}
                  textAnchor="middle"
                  fontSize={13}
                  fontWeight={isHighlighted ? 700 : 500}
                  fill={isHighlighted ? "var(--rust)" : "var(--walnut-soft)"}
                >
                  {item.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
