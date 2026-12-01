"use client";

import { useCallback, useEffect, useState } from "react";
import {
  absenMasuk,
  absenPulang,
  formatJamWITA,
  getAbsensiHariIni,
  getRiwayatAbsensiSaya,
  getSettings,
  isTerlambat,
} from "@/lib/queries";
import type { Absensi } from "@/lib/types";

function formatTanggalPendekWITA(tanggal: string): string {
  return new Date(`${tanggal}T12:00:00+08:00`).toLocaleDateString("id-ID", {
    timeZone: "Asia/Makassar",
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export default function AbsenCard() {
  const [hariIni, setHariIni] = useState<Absensi | null>(null);
  const [riwayat, setRiwayat] = useState<Absensi[]>([]);
  const [jamMulai, setJamMulai] = useState("");
  const [toleransi, setToleransi] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    const [absenToday, history, settings] = await Promise.all([
      getAbsensiHariIni(),
      getRiwayatAbsensiSaya(7),
      getSettings(),
    ]);
    setHariIni(absenToday);
    setRiwayat(history);
    setJamMulai(settings.AbsenJamMulai ?? "");
    setToleransi(settings.AbsenToleransiMenit ?? "");
  }, []);

  useEffect(() => {
    let active = true;
    loadData()
      .catch((err) => {
        console.error(err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadData]);

  async function handleAbsenMasuk() {
    setSubmitting(true);
    try {
      await absenMasuk();
      await loadData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      alert("Gagal absen: " + msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAbsenPulang() {
    if (!confirm("Yakin absen pulang sekarang?")) return;
    setSubmitting(true);
    try {
      await absenPulang();
      await loadData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      alert("Gagal absen: " + msg);
    } finally {
      setSubmitting(false);
    }
  }

  const tanggalHariIniLabel = new Date().toLocaleDateString("id-ID", {
    timeZone: "Asia/Makassar",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  if (loading) {
    return (
      <section className="rounded-xl border border-[var(--line)] bg-[var(--white)] p-4 md:p-6 space-y-3">
        <h2 className="font-display text-lg font-semibold text-[var(--forest)]">Absensi</h2>
        <p className="text-sm text-[var(--walnut-soft)]">Memuat...</p>
      </section>
    );
  }

  const hasJamMulai = jamMulai.trim() !== "";
  const terlambatHariIni = hariIni ? isTerlambat(hariIni.jam_masuk, jamMulai, toleransi) : false;

  return (
    <section className="hp-absen-card rounded-xl border border-[var(--line)] bg-[var(--white)] p-4 md:p-6 space-y-3">
      <div>
        <h2 className="font-display text-lg font-semibold text-[var(--forest)]">Absensi</h2>
        <p className="text-xs text-[var(--walnut-soft)]">{tanggalHariIniLabel}</p>
      </div>

      {!hariIni && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[var(--walnut-soft)]">Belum absen masuk</p>
          <button
            type="button"
            onClick={handleAbsenMasuk}
            disabled={submitting}
            className="min-h-[44px] rounded-lg bg-[var(--forest)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {submitting ? "Memproses..." : "Absen Masuk"}
          </button>
        </div>
      )}

      {hariIni && !hariIni.jam_pulang && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-medium text-[var(--walnut)]">
              Masuk pukul {formatJamWITA(hariIni.jam_masuk)} WITA
            </p>
            {terlambatHariIni ? (
              <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-[var(--red-tint)] text-[var(--red)]">
                Terlambat
              </span>
            ) : hasJamMulai ? (
              <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-[var(--green-tint)] text-[var(--green-ok)]">
                Tepat waktu
              </span>
            ) : null}
          </div>
          <button
            type="button"
            onClick={handleAbsenPulang}
            disabled={submitting}
            className="min-h-[44px] rounded-lg bg-[var(--rust)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {submitting ? "Memproses..." : "Absen Pulang"}
          </button>
        </div>
      )}

      {hariIni && hariIni.jam_pulang && (
        <div className="space-y-1">
          <p className="text-sm font-medium text-[var(--walnut)]">
            Masuk {formatJamWITA(hariIni.jam_masuk)} · Pulang {formatJamWITA(hariIni.jam_pulang)} WITA
          </p>
          <p className="text-xs font-semibold text-[var(--green-ok)]">Absensi hari ini selesai ✓</p>
        </div>
      )}

      <div className="pt-2 border-t border-[var(--line)] space-y-2">
        <p className="text-xs font-semibold text-[var(--walnut-soft)]">Riwayat 7 hari terakhir</p>
        {riwayat.length === 0 ? (
          <p className="text-sm text-[var(--walnut-soft)]">Belum ada riwayat absen.</p>
        ) : (
          <ul className="divide-y divide-[var(--line)]">
            {riwayat.map((row) => {
              const late = isTerlambat(row.jam_masuk, jamMulai, toleransi);
              return (
                <li key={row.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                  <span className="text-[var(--walnut)]">{formatTanggalPendekWITA(row.tanggal)}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-[var(--walnut-soft)]">
                      {formatJamWITA(row.jam_masuk)} – {row.jam_pulang ? formatJamWITA(row.jam_pulang) : "—"}
                    </span>
                    {late && (
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[var(--red-tint)] text-[var(--red)]">
                        Terlambat
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
