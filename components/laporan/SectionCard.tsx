"use client";

import type { ReactNode } from "react";

type SectionCardProps = {
  title: string;
  subtitle?: string;
  badge?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
};

export default function SectionCard({
  title,
  subtitle,
  badge,
  action,
  children,
  className = "",
}: SectionCardProps) {
  return (
    <section
      className={`min-w-0 rounded-2xl border border-[var(--line)] bg-[var(--white)] shadow-sm p-4 md:p-5 space-y-4 ${className}`.trim()}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-lg font-semibold text-[var(--forest)]">
              {title}
            </h2>
            {badge && (
              <span className="inline-flex items-center rounded-full bg-[var(--cream-alt)] text-[var(--walnut-soft)] px-2 py-0.5 text-[0.6875rem] font-semibold uppercase tracking-wide shrink-0">
                {badge}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="text-xs text-[var(--walnut-soft)] mt-0.5">{subtitle}</p>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {children}
    </section>
  );
}
