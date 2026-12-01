"use client";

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
  return String(Math.round(n));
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
}: BarChartProps) {
  const width = 560;
  const height = 210;
  const padLeft = 46;
  const padRight = 10;
  const padTop = 20;
  const padBottom = 26;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const allValues = items.flatMap((it) => it.values);
  const rawMax = Math.max(0, ...allValues);
  const rawMin = Math.min(0, ...allValues);
  const maxVal = rawMax === 0 && rawMin === 0 ? 1 : rawMax;
  const minVal = rawMin;
  const range = maxVal - minVal || 1;
  const zeroY = padTop + (maxVal / range) * plotH;

  const hasNegative = minVal < 0;
  const gridValues = hasNegative
    ? [maxVal, maxVal / 2, 0, minVal]
    : [maxVal, maxVal * 0.66, maxVal * 0.33, 0];

  const count = items.length || 1;
  const groupW = plotW / count;
  const seriesCount = Math.max(1, series.length);
  const groupInnerW = groupW * (seriesCount > 1 ? 0.78 : 0.68);
  const gapBetweenBars = seriesCount > 1 ? 2 : 0;
  const barW = Math.max(
    2,
    (groupInnerW - gapBetweenBars * (seriesCount - 1)) / seriesCount
  );

  const labelStep = count > 15 ? Math.ceil(count / 7) : 1;
  function shouldShowXLabel(idx: number) {
    if (count <= 15) return true;
    if (idx === 0 || idx === count - 1) return true;
    if (idx % labelStep !== 0) return false;
    return count - 1 - idx >= Math.ceil(labelStep / 2);
  }

  const fmtTooltip = formatValue ?? ((v: number) => String(Math.round(v)));
  const renderValueText = showValueLabels && count <= 14;

  return (
    <div className="space-y-2">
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
        className="w-full h-auto block"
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
                y={y + 3}
                textAnchor="end"
                fontSize={10}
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
                    {renderValueText && val !== 0 && (
                      <text
                        x={x + barW / 2}
                        y={val >= 0 ? y - 4 : y + barH + 10}
                        textAnchor="middle"
                        fontSize={9}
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
                  y={height - 6}
                  textAnchor="middle"
                  fontSize={10}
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
