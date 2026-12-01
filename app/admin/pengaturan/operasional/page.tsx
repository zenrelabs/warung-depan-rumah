"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getSettings, setSetting } from "@/lib/queries";
import type { Settings } from "@/lib/types";

export default function OperasionalPage() {
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  const [storeOpen, setStoreOpen] = useState(true);
  const [allowOutside, setAllowOutside] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const settings: Settings = await getSettings();
      setStoreOpen((settings.StoreOpen ?? "true").toLowerCase() === "true");
      setAllowOutside((settings.AllowOrderOutsideHours ?? "false").toLowerCase() === "true");
      setLoading(false);
    }
    load();
  }, []);

  async function handleToggleStoreOpen() {
    const next = !storeOpen;
    setStoreOpen(next);
    try {
      await setSetting("StoreOpen", String(next));
    } catch (err) {
      console.error(err);
      setStoreOpen(!next);
      setMessage("Gagal mengubah status buka/tutup.");
    }
  }

  async function handleToggleAllowOutside() {
    const next = !allowOutside;
    setAllowOutside(next);
    try {
      await setSetting("AllowOrderOutsideHours", String(next));
    } catch (err) {
      console.error(err);
      setAllowOutside(!next);
      setMessage("Gagal mengubah pengaturan jam operasional.");
    }
  }

  if (loading) {
    return <div className="p-6 text-[var(--walnut)]">Memuat...</div>;
  }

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
          Operasional
        </h1>
      </div>

      {message && (
        <div className="rounded-lg border border-[var(--forest-tint)] bg-[var(--cream)] px-4 py-3 text-sm">
          {message}
        </div>
      )}

      {/* TOGGLES */}
      <section className="space-y-4 rounded-xl border border-[var(--line)] bg-[var(--white)] p-4 md:p-6">
        <h2 className="font-display text-lg font-semibold text-[var(--forest)]">Status Operasional</h2>

        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium">Warung sedang buka</p>
            <p className="text-xs text-[var(--walnut-soft)]">
              Kalau dimatikan, customer tidak bisa memesan.
            </p>
          </div>
          <button
            onClick={handleToggleStoreOpen}
            className={`w-12 min-h-[44px] flex items-center rounded-full transition-colors ${
              storeOpen ? "bg-[var(--green-ok)]" : "bg-[var(--line)]"
            }`}
          >
            <span
              className={`block w-5 h-5 bg-white rounded-full shadow transform transition-transform ${
                storeOpen ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium">Izinkan pesan di luar jam operasional</p>
            <p className="text-xs text-[var(--walnut-soft)]">
              Kalau aktif, customer tetap bisa checkout walau warung ditandai tutup.
            </p>
          </div>
          <button
            onClick={handleToggleAllowOutside}
            className={`w-12 min-h-[44px] flex items-center rounded-full transition-colors ${
              allowOutside ? "bg-[var(--green-ok)]" : "bg-[var(--line)]"
            }`}
          >
            <span
              className={`block w-5 h-5 bg-white rounded-full shadow transform transition-transform ${
                allowOutside ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>
      </section>
    </div>
  );
}
