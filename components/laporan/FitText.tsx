"use client";

import { useCallback, useEffect, useLayoutEffect, useRef } from "react";

type FitTextProps = {
  children: string;
  className?: string;
  minRatio?: number;
  title?: string;
};

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export default function FitText({
  children,
  className = "",
  minRatio = 0.5,
  title,
}: FitTextProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);

  const sesuaikan = useCallback(() => {
    const wadah = containerRef.current;
    const span = textRef.current;
    if (!wadah || !span) return;

    span.style.fontSize = "";
    span.style.whiteSpace = "";
    span.style.overflowWrap = "";
    span.style.display = "";

    const maks = parseFloat(getComputedStyle(span).fontSize);
    if (!Number.isFinite(maks) || maks <= 0) return;

    const lebarWadah = wadah.clientWidth;
    const lebarTeks = span.getBoundingClientRect().width;

    if (lebarWadah > 0 && lebarTeks > lebarWadah) {
      const ukuran = Math.max(
        maks * minRatio,
        Math.floor(((maks * lebarWadah) / lebarTeks) * 10) / 10 - 0.1
      );
      span.style.fontSize = `${ukuran}px`;

      const lebarSetelah = span.getBoundingClientRect().width;
      if (lebarSetelah > lebarWadah) {
        span.style.display = "block";
        span.style.whiteSpace = "normal";
        span.style.overflowWrap = "anywhere";
      }
    }
  }, [minRatio]);

  useIsomorphicLayoutEffect(() => {
    sesuaikan();
  }, [sesuaikan, children, className]);

  useEffect(() => {
    const wadah = containerRef.current;
    if (!wadah) return;

    let lastWidth = wadah.clientWidth;
    let observer: ResizeObserver | null = null;

    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver((entries) => {
        const nextWidth = entries[0]?.contentRect.width ?? wadah.clientWidth;
        if (Math.abs(nextWidth - lastWidth) > 0.5) {
          lastWidth = nextWidth;
          sesuaikan();
        }
      });
      observer.observe(wadah);
    }

    let cancelled = false;
    if (typeof document !== "undefined" && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) sesuaikan();
      });
    }

    return () => {
      cancelled = true;
      observer?.disconnect();
    };
  }, [sesuaikan]);

  return (
    <div ref={containerRef} className="w-full min-w-0">
      <span
        ref={textRef}
        title={title ?? children}
        className={`inline-block whitespace-nowrap ${className}`.trim()}
      >
        {children}
      </span>
    </div>
  );
}
