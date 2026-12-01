"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { applyMode, getStoredMode } from "@/lib/tampilan";

export default function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const pathname = usePathname();

  useEffect(() => {
    setTheme(getStoredMode());
  }, []);

  function toggleTheme() {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    applyMode(next);
  }

  const isAdminPage = pathname?.startsWith("/admin") && pathname !== "/admin/login";
  if (isAdminPage) return null;

  return (
    <button
      onClick={toggleTheme}
      title="Ganti mode terang/gelap"
      className="hp-theme-toggle fixed left-3.5 bottom-3.5 z-50 w-10 h-10 rounded-full bg-[var(--white)] border border-[var(--line)] shadow-md flex items-center justify-center text-lg"
    >
      {theme === "light" ? "🌙" : "☀️"}
    </button>
  );
}
