"use client";

import FitText from "@/components/laporan/FitText";

type KpiCardProps = {
  label: string;
  value: string;
  subtext?: string;
  deltaPercent?: number | null;
  valueTone?: "default" | "forest" | "rust" | "red";
  variant?: "card" | "soft";
};

const TONE_CLASS: Record<NonNullable<KpiCardProps["valueTone"]>, string> = {
  default: "text-[var(--walnut)]",
  forest: "text-[var(--forest)]",
  rust: "text-[var(--rust)]",
  red: "text-[var(--red)]",
};

export default function KpiCard({
  label,
  value,
  subtext,
  deltaPercent = null,
  valueTone = "default",
  variant = "card",
}: KpiCardProps) {
  const containerClass =
    variant === "soft"
      ? "rounded-xl bg-[var(--cream-alt)] p-3.5 flex flex-col gap-1.5 min-w-0"
      : "rounded-2xl border border-[var(--line)] bg-[var(--white)] shadow-sm p-4 flex flex-col gap-1.5 min-w-0";

  return (
    <div className={containerClass}>
      <p className="text-[0.6875rem] uppercase tracking-wide font-semibold text-[var(--walnut-soft)]">
        {label}
      </p>
      <FitText
        className={`font-sans tabular-nums text-xl md:text-2xl font-bold ${TONE_CLASS[valueTone]}`}
        title={value}
      >
        {value}
      </FitText>
      <div className="flex items-center flex-wrap gap-1.5 mt-auto pt-0.5">
        {deltaPercent !== null && deltaPercent !== undefined && (
          <span
            className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold ${
              deltaPercent >= 0
                ? "bg-[var(--green-tint)] text-[var(--green-ok)]"
                : "bg-[var(--red-tint)] text-[var(--red)]"
            }`}
          >
            {deltaPercent >= 0 ? "▲" : "▼"} {Math.abs(deltaPercent)}%
          </span>
        )}
        {subtext && (
          <span className="text-xs text-[var(--walnut-soft)]">{subtext}</span>
        )}
      </div>
    </div>
  );
}
