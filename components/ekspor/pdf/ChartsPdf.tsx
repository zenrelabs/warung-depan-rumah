import type { ComponentProps } from "react";
import { Circle, G, Line, Path, Rect, Svg, Text, View } from "@react-pdf/renderer";
import { formatRupiah } from "@/lib/ekspor/kesimpulan";
import { bersihkanTeks, potongTeks } from "@/lib/ekspor/teks";

type SvgTextProps = Extract<ComponentProps<typeof Text>, { x: string | number }>;
type SvgTextStyle = SvgTextProps["style"];

function SvgText({
  x,
  y,
  fill,
  fontSize = 6.5,
  fontFamily = "Helvetica",
  textAnchor = "start",
  dominantBaseline = "auto",
  children,
}: {
  x: number;
  y: number;
  fill: string;
  fontSize?: number;
  fontFamily?: "Helvetica" | "Helvetica-Bold";
  textAnchor?: "start" | "middle" | "end";
  dominantBaseline?: "auto" | "middle" | "central" | "hanging";
  children: string;
}) {
  return (
    <Text
      x={x}
      y={y}
      fill={fill}
      textAnchor={textAnchor}
      dominantBaseline={dominantBaseline}
      style={{ fontSize, fontFamily, fill } as SvgTextStyle}
    >
      {children}
    </Text>
  );
}

export function formatSumbuSingkat(nilai: number): string {
  if (!Number.isFinite(nilai) || nilai === 0) return "0";
  const sign = nilai < 0 ? "-" : "";
  const abs = Math.abs(nilai);
  if (abs >= 1_000_000) {
    const jt = abs / 1_000_000;
    const str = jt >= 10 ? Math.round(jt).toString() : jt.toFixed(1).replace(".0", "").replace(".", ",");
    return `${sign}${str}jt`;
  }
  if (abs >= 1_000) {
    const k = abs / 1_000;
    const str = k >= 10 ? Math.round(k).toString() : k.toFixed(1).replace(".0", "").replace(".", ",");
    return `${sign}${str}k`;
  }
  return `${sign}${Math.round(abs)}`;
}

export type BarDatum = {
  label: string;
  value: number;
  value2?: number;
  highlight?: boolean;
};

export type BarChartPdfProps = {
  data: BarDatum[];
  width?: number;
  height?: number;
  colorPrimary: string;
  colorHighlight?: string;
  colorSecondary?: string;
  colorNegative?: string;
  textColor: string;
  mutedColor: string;
  gridColor: string;
  dualSeries?: boolean;
  legendPrimary?: string;
  legendSecondary?: string;
};

export function BarChartPdf({
  data,
  width = 505,
  height = 88,
  colorPrimary,
  colorHighlight,
  colorSecondary,
  colorNegative,
  textColor,
  mutedColor,
  gridColor,
  dualSeries = false,
  legendPrimary,
  legendSecondary,
}: BarChartPdfProps) {
  if (data.length === 0) {
    return (
      <View style={{ paddingVertical: 14, alignItems: "center" }}>
        <Text style={{ fontSize: 7.5, color: mutedColor, fontFamily: "Helvetica" }}>
          Belum ada data grafik.
        </Text>
      </View>
    );
  }

  const padLeft = 34;
  const padRight = 6;
  const padTop = 8;
  const padBottom = 16;
  const plotW = Math.max(40, width - padLeft - padRight);
  const plotH = Math.max(24, height - padTop - padBottom);

  const allVals: number[] = [0];
  for (const d of data) {
    allVals.push(Number.isFinite(d.value) ? d.value : 0);
    if (dualSeries && d.value2 !== undefined) {
      allVals.push(Number.isFinite(d.value2) ? d.value2 : 0);
    }
  }
  const rawMax = Math.max(...allVals);
  const rawMin = Math.min(...allVals);

  let yMax = rawMax > 0 ? rawMax * 1.1 : 0;
  let yMin = rawMin < 0 ? rawMin * 1.1 : 0;
  if (yMax === 0 && yMin === 0) {
    yMax = 100;
  }
  const span = Math.max(1, yMax - yMin);
  const yZero = padTop + (yMax / span) * plotH;

  const hasExplicitHighlight = data.some((d) => d.highlight);
  let maxSingleIdx = -1;
  if (!dualSeries && !hasExplicitHighlight) {
    let best = 0;
    data.forEach((d, idx) => {
      if (d.value > best) {
        best = d.value;
        maxSingleIdx = idx;
      }
    });
  }

  const slotW = plotW / data.length;
  const labelStep = data.length > 34 ? Math.ceil(data.length / 16) : 1;

  const gridTicks: number[] = [];
  if (yMin < 0) {
    gridTicks.push(yMax, 0, yMin);
  } else {
    gridTicks.push(yMax, yMax / 2, 0);
  }

  return (
    <View>
      {dualSeries && (legendPrimary || legendSecondary) && (
        <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 10, marginBottom: 3 }}>
          {legendPrimary && (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
              <View style={{ width: 6, height: 6, borderRadius: 1, backgroundColor: colorPrimary }} />
              <Text style={{ fontSize: 6.5, color: mutedColor, fontFamily: "Helvetica" }}>
                {bersihkanTeks(legendPrimary)}
              </Text>
            </View>
          )}
          {legendSecondary && (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
              <View
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 1,
                  backgroundColor: colorSecondary ?? colorHighlight ?? colorPrimary,
                }}
              />
              <Text style={{ fontSize: 6.5, color: mutedColor, fontFamily: "Helvetica" }}>
                {bersihkanTeks(legendSecondary)}
              </Text>
            </View>
          )}
        </View>
      )}
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        {gridTicks.map((tick, idx) => {
          const yPos = padTop + ((yMax - tick) / span) * plotH;
          const isZero = Math.abs(tick) < 1e-6;
          return (
            <G key={`grid-${idx}`}>
              <Line
                x1={padLeft}
                y1={yPos}
                x2={padLeft + plotW}
                y2={yPos}
                stroke={isZero ? mutedColor : gridColor}
                strokeWidth={isZero ? 0.8 : 0.5}
              />
              <SvgText
                x={padLeft - 3}
                y={yPos + 2}
                fill={mutedColor}
                fontSize={6}
                textAnchor="end"
              >
                {formatSumbuSingkat(tick)}
              </SvgText>
            </G>
          );
        })}

        {data.map((d, idx) => {
          const cx = padLeft + idx * slotW + slotW / 2;
          const labelBersih = bersihkanTeks(d.label);
          const showLabel = idx % labelStep === 0 || idx === data.length - 1;

          if (dualSeries) {
            const groupW = Math.min(26, slotW * 0.72);
            const barW = Math.max(2, (groupW - 2) / 2);
            const x1 = cx - groupW / 2;
            const x2 = x1 + barW + 2;

            const v1 = Number.isFinite(d.value) ? d.value : 0;
            const h1 = (Math.abs(v1) / span) * plotH;
            const y1 = v1 >= 0 ? yZero - h1 : yZero;

            const v2 = Number.isFinite(d.value2 ?? 0) ? (d.value2 ?? 0) : 0;
            const h2 = (Math.abs(v2) / span) * plotH;
            const y2 = v2 >= 0 ? yZero - h2 : yZero;
            const fill2 = v2 < 0 ? (colorNegative ?? colorSecondary ?? colorPrimary) : (colorSecondary ?? colorHighlight ?? colorPrimary);

            return (
              <G key={`bar-${idx}`}>
                {h1 > 0.3 && (
                  <Rect x={x1} y={y1} width={barW} height={h1} rx={1} fill={colorPrimary} />
                )}
                {h2 > 0.3 && (
                  <Rect x={x2} y={y2} width={barW} height={h2} rx={1} fill={fill2} />
                )}
                {showLabel && (
                  <SvgText
                    x={cx}
                    y={height - 4}
                    fill={textColor}
                    fontSize={6}
                    textAnchor="middle"
                  >
                    {labelBersih}
                  </SvgText>
                )}
              </G>
            );
          }

          const barW = Math.max(2.5, Math.min(18, slotW * 0.64));
          const val = Number.isFinite(d.value) ? d.value : 0;
          const h = (Math.abs(val) / span) * plotH;
          const y = val >= 0 ? yZero - h : yZero;
          const isHighlighted = Boolean(d.highlight) || idx === maxSingleIdx;
          const fillColor =
            val < 0
              ? (colorNegative ?? colorPrimary)
              : isHighlighted
                ? (colorHighlight ?? colorPrimary)
                : colorPrimary;

          return (
            <G key={`bar-${idx}`}>
              {h > 0.3 && (
                <Rect
                  x={cx - barW / 2}
                  y={y}
                  width={barW}
                  height={h}
                  rx={1}
                  fill={fillColor}
                />
              )}
              {showLabel && (
                <SvgText
                  x={cx}
                  y={height - 4}
                  fill={isHighlighted ? textColor : mutedColor}
                  fontSize={5.8}
                  fontFamily={isHighlighted ? "Helvetica-Bold" : "Helvetica"}
                  textAnchor="middle"
                >
                  {labelBersih}
                </SvgText>
              )}
            </G>
          );
        })}
      </Svg>
    </View>
  );
}

export type DonutSegment = {
  label: string;
  value: number;
  persen: number;
  color: string;
};

export type DonutPdfProps = {
  segments: DonutSegment[];
  size?: number;
  strokeWidth?: number;
  centerLabel: string;
  centerValue: string;
  textColor: string;
  mutedColor: string;
  emptyColor: string;
  emptyText?: string;
};

export function DonutPdf({
  segments,
  size = 74,
  strokeWidth = 12,
  centerLabel,
  centerValue,
  textColor,
  mutedColor,
  emptyColor,
  emptyText,
}: DonutPdfProps) {
  const positif = segments.filter((s) => Number.isFinite(s.value) && s.value > 0);
  const total = positif.reduce((sum, s) => sum + s.value, 0);

  if ((total <= 0 || positif.length === 0) && emptyText) {
    return (
      <View style={{ paddingVertical: 18, alignItems: "center", justifyContent: "center" }}>
        <Text style={{ fontSize: 7.5, color: mutedColor, fontFamily: "Helvetica", textAlign: "center" }}>
          {bersihkanTeks(emptyText)}
        </Text>
      </View>
    );
  }

  const cx = size / 2;
  const cy = size / 2;
  const r = Math.max(8, (size - strokeWidth) / 2 - 2);

  const busur: { d: string; color: string }[] = [];
  if (positif.length > 1 && total > 0) {
    let sudut = -Math.PI / 2;
    for (const seg of positif) {
      const fraksi = seg.value / total;
      const sapuan = Math.min(Math.PI * 1.999, fraksi * Math.PI * 2);
      if (sapuan > 0.002) {
        const x1 = cx + r * Math.cos(sudut);
        const y1 = cy + r * Math.sin(sudut);
        const x2 = cx + r * Math.cos(sudut + sapuan);
        const y2 = cy + r * Math.sin(sudut + sapuan);
        const busurBesar = sapuan > Math.PI ? 1 : 0;
        const d = `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r.toFixed(2)} ${r.toFixed(2)} 0 ${busurBesar} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
        busur.push({ d, color: seg.color });
      }
      sudut += fraksi * Math.PI * 2;
    }
  }

  const legendaTampil = segments.slice(0, 5);

  return (
    <View style={{ alignItems: "center" }}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {total <= 0 || positif.length === 0 ? (
          <Circle cx={cx} cy={cy} r={r} stroke={emptyColor} strokeWidth={strokeWidth} fill="none" />
        ) : positif.length === 1 ? (
          <Circle
            cx={cx}
            cy={cy}
            r={r}
            stroke={positif[0].color}
            strokeWidth={strokeWidth}
            fill="none"
          />
        ) : (
          <G>
            {busur.map((b, i) => (
              <Path
                key={`arc-${i}`}
                d={b.d}
                stroke={b.color}
                strokeWidth={strokeWidth}
                fill="none"
              />
            ))}
          </G>
        )}

        <SvgText
          x={cx}
          y={cy - 3}
          fill={mutedColor}
          fontSize={5.8}
          textAnchor="middle"
        >
          {bersihkanTeks(centerLabel)}
        </SvgText>
        <SvgText
          x={cx}
          y={cy + 6}
          fill={textColor}
          fontSize={7.2}
          fontFamily="Helvetica-Bold"
          textAnchor="middle"
        >
          {bersihkanTeks(centerValue)}
        </SvgText>
      </Svg>

      {legendaTampil.length > 0 && (
        <View style={{ width: "100%", marginTop: 5, gap: 2.5 }}>
          {legendaTampil.map((seg, idx) => (
            <View
              key={`leg-${idx}`}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 4,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4, flex: 1 }}>
                <View
                  style={{
                    width: 5.5,
                    height: 5.5,
                    borderRadius: 3,
                    backgroundColor: seg.color,
                  }}
                />
                <Text style={{ fontSize: 6.5, color: textColor, fontFamily: "Helvetica" }}>
                  {potongTeks(seg.label, 14)}
                </Text>
              </View>
              <Text style={{ fontSize: 6.2, color: mutedColor, fontFamily: "Helvetica" }}>
                {`${formatRupiah(seg.value)} (${seg.persen.toFixed(0)}%)`}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

export type HBarItem = {
  label: string;
  qty: number;
  value: number;
};

export type HBarPdfProps = {
  items: HBarItem[];
  width?: number;
  barColor: string;
  trackColor: string;
  textColor: string;
  mutedColor: string;
  emptyText?: string;
};

export function HBarPdf({
  items,
  width = 152,
  barColor,
  trackColor,
  textColor,
  mutedColor,
  emptyText = "Belum ada menu terjual",
}: HBarPdfProps) {
  if (items.length === 0) {
    return (
      <View style={{ paddingVertical: 18, alignItems: "center", justifyContent: "center" }}>
        <Text style={{ fontSize: 7.5, color: mutedColor, fontFamily: "Helvetica", textAlign: "center" }}>
          {bersihkanTeks(emptyText)}
        </Text>
      </View>
    );
  }

  const topItems = items.slice(0, 5);
  const maxQty = Math.max(1, ...topItems.map((it) => it.qty));
  const rowH = 22;
  const totalH = topItems.length * rowH;

  return (
    <Svg width={width} height={totalH} viewBox={`0 0 ${width} ${totalH}`}>
      {topItems.map((item, idx) => {
        const yTop = idx * rowH;
        const barW = Math.max(3, (item.qty / maxQty) * width);
        const label = potongTeks(item.label, 18);
        const kanan = `${item.qty}x ${formatRupiah(item.value)}`;
        return (
          <G key={`hbar-${idx}`}>
            <SvgText
              x={0}
              y={yTop + 7}
              fill={textColor}
              fontSize={6.5}
              textAnchor="start"
            >
              {label}
            </SvgText>
            <SvgText
              x={width}
              y={yTop + 7}
              fill={mutedColor}
              fontSize={6.2}
              fontFamily="Helvetica-Bold"
              textAnchor="end"
            >
              {kanan}
            </SvgText>
            <Rect
              x={0}
              y={yTop + 10.5}
              width={width}
              height={5}
              rx={2.5}
              fill={trackColor}
            />
            <Rect
              x={0}
              y={yTop + 10.5}
              width={barW}
              height={5}
              rx={2.5}
              fill={barColor}
            />
          </G>
        );
      })}
    </Svg>
  );
}
