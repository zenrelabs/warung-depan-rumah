"use client";

import type { ReactNode } from "react";

type LipatanRincianProps = {
  judul: string;
  keterangan: string;
  defaultOpen?: boolean;
  children: ReactNode;
};

export default function LipatanRincian({
  judul,
  keterangan,
  defaultOpen = false,
  children,
}: LipatanRincianProps) {
  return (
    <details
      open={defaultOpen ? true : undefined}
      className="min-w-0 rounded-2xl border border-[var(--line)] bg-[var(--white)] shadow-sm [&[open]_.lipat-panah]:rotate-180"
    >
      <summary className="flex min-h-[2.75rem] cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-4 py-3 md:px-5 marker:content-none [&::-webkit-details-marker]:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--forest)]">
        <span className="min-w-0 block">
          <span className="block font-display text-base font-semibold text-[var(--forest)]">
            {judul}
          </span>
          <span className="block text-xs text-[var(--walnut-soft)] mt-0.5">
            {keterangan}
          </span>
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="none"
          className="lipat-panah h-5 w-5 shrink-0 text-[var(--walnut-soft)] transition-transform duration-200 motion-reduce:transition-none"
        >
          <path
            d="M5.5 7.75L10 12.25L14.5 7.75"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </summary>
      <div className="p-4 md:p-5 pt-0">
        <div className="border-t border-[var(--line)] pt-4 space-y-5">
          {children}
        </div>
      </div>
    </details>
  );
}
