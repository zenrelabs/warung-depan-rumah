"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getSettings, setSetting, getMyProfile } from "@/lib/queries";
import {
  ACCENTS,
  FONT_SIZES,
  applyAccent,
  applyFontSize,
  applyMode,
  getStoredFontSize,
  getStoredMode,
} from "@/lib/tampilan";
import type { Settings, AdminProfile } from "@/lib/types";

export default function TampilanPage() {
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  const [themeColor, setThemeColor] = useState("hijau");
  const [mode, setMode] = useState<"light" | "dark">("light");
  const [fontSize, setFontSize] = useState("normal");

  useEffect(() => {
    setMode(getStoredMode());
    setFontSize(getStoredFontSize());

    async function load() {
      setLoading(true);
      const prof = await getMyProfile();
      setProfile(prof);

      const settings: Settings = await getSettings();
      setThemeColor(settings.ThemeColor || "hijau");
      setLoading(false);
    }
    load();
  }, []);

  function handleModeChange(nextMode: "light" | "dark") {
    setMode(nextMode);
    applyMode(nextMode);
  }

  async function handleThemeChange(value: string) {
    const prev = themeColor;
    setThemeColor(value);
    applyAccent(value);
    try {
      await setSetting("ThemeColor", value);
      setMessage("Warna tema disimpan.");
    } catch (err) {
      console.error(err);
      setThemeColor(prev);
      applyAccent(prev);
      setMessage("Gagal menyimpan warna tema.");
    }
  }

  function handleFontSizeChange(value: string) {
    setFontSize(value);
    applyFontSize(value);
  }

  if (loading) {
    return <div className="p-6 text-[var(--walnut)]">Memuat...</div>;
  }

  const canChangeTheme = profile?.role === "super" || profile?.role === "admin";

  return (
    <div className="max-w-2xl mx-auto p-4 md:p-6 space-y-8 text-[var(--walnut)]">
      <div>
        <Link
          href="/admin/pengaturan"
          className="text-sm text-[var(--rust)] hover:underline inline-flex items-center min-h-[44px] mb-2"
        >
          ← Pengaturan
        </Link>
        <h1 className="font-display text-3xl font-bold text-[var(--forest-dark)] tracking-tight">
          Tampilan
        </h1>
      </div>

      {message && (
        <div className="rounded-lg border border-[var(--forest-tint)] bg-[var(--cream)] px-4 py-3 text-sm">
          {message}
        </div>
      )}

      {/* TAMPILAN */}
      <section className="space-y-4 rounded-xl border border-[var(--line)] bg-[var(--white)] p-4 md:p-6">
        <h2 className="font-display text-lg font-semibold text-[var(--forest)]">Tampilan</h2>

        <div className="space-y-2">
          <p className="text-sm font-medium">Mode</p>
          <div className="flex flex-wrap gap-3">
            {[
              { value: "light" as const, label: "Terang" },
              { value: "dark" as const, label: "Gelap" },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => handleModeChange(opt.value)}
                className={`flex items-center gap-2 min-h-[44px] rounded-full border px-3 py-2 text-sm ${
                  mode === opt.value
                    ? "border-[var(--forest)] bg-[var(--forest-tint)]"
                    : "border-[var(--line)] bg-[var(--white)]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-[var(--walnut-soft)]">Berlaku di perangkat ini saja.</p>
        </div>

        {canChangeTheme && (
          <div className="space-y-2">
            <p className="text-sm font-medium">Warna Tema</p>
            <div className="flex flex-wrap gap-3">
              {ACCENTS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => handleThemeChange(preset.value)}
                  className={`flex items-center gap-2 min-h-[44px] rounded-full border px-3 py-2 text-sm ${
                    themeColor === preset.value
                      ? "border-[var(--forest)] bg-[var(--forest-tint)]"
                      : "border-[var(--line)] bg-[var(--white)]"
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full border border-black/10"
                    style={{
                      background: `linear-gradient(135deg, ${preset.swatch} 50%, ${preset.bg} 50%)`,
                    }}
                  />
                  {preset.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-[var(--walnut-soft)]">
              Berlaku untuk seluruh web, termasuk halaman pelanggan.
            </p>
          </div>
        )}

        <div className="space-y-2">
          <p className="text-sm font-medium">Ukuran Font</p>
          <div className="flex flex-wrap gap-3">
            {FONT_SIZES.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => handleFontSizeChange(item.value)}
                className={`flex items-center gap-2 min-h-[44px] rounded-full border px-3 py-2 text-sm ${
                  fontSize === item.value
                    ? "border-[var(--forest)] bg-[var(--forest-tint)]"
                    : "border-[var(--line)] bg-[var(--white)]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-[var(--walnut-soft)]">Berlaku di perangkat ini saja.</p>
        </div>
      </section>
    </div>
  );
}
