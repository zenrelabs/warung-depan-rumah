"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  getMyProfile,
  getSettings,
  setSetting,
  getDaftarStaf,
  getAbsensiRentang,
  tanggalHariIniWITA,
  formatJamWITA,
  isTerlambat,
} from "@/lib/queries";
import type { Absensi, AdminProfile } from "@/lib/types";

type StafItem = { id: string; nama: string; role: string };

type JadwalTersimpan = {
  hariKerja: number[];
  jamMulai: string;
  toleransiMenit: string;
};

const HARI_KERJA_OPTIONS: { value: number; label: string }[] = [
  { value: 1, label: "Sen" },
  { value: 2, label: "Sel" },
  { value: 3, label: "Rab" },
  { value: 4, label: "Kam" },
  { value: 5, label: "Jum" },
  { value: 6, label: "Sab" },
  { value: 7, label: "Min" },
];

const WEEKDAY_MAP: Record<string, number> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 7,
};

function parseHariKerja(raw?: string): number[] {
  if (!raw || raw.trim() === "") return [1, 2, 3, 4, 5, 6, 7];
  const parsed = raw
    .split(",")
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= 7);
  return parsed.length > 0
    ? Array.from(new Set(parsed)).sort((a, b) => a - b)
    : [1, 2, 3, 4, 5, 6, 7];
}

function getHariNomorWITA(tanggal: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) return null;
  const date = new Date(`${tanggal}T12:00:00+08:00`);
  if (Number.isNaN(date.getTime())) return null;
  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Makassar",
    weekday: "short",
  }).format(date);
  return WEEKDAY_MAP[weekday] ?? null;
}

function getRentangBulan(bulanStr: string): { dari: string; sampai: string } | null {
  if (!/^\d{4}-\d{2}$/.test(bulanStr)) return null;
  const [tahunPart, bulanPart] = bulanStr.split("-");
  const tahun = Number(tahunPart);
  const bulan = Number(bulanPart);
  if (!Number.isInteger(tahun) || !Number.isInteger(bulan) || bulan < 1 || bulan > 12) {
    return null;
  }
  const lastDay = new Date(Date.UTC(tahun, bulan, 0)).getUTCDate();
  return {
    dari: `${tahunPart}-${bulanPart}-01`,
    sampai: `${tahunPart}-${bulanPart}-${String(lastDay).padStart(2, "0")}`,
  };
}

function formatPeran(role: string): string {
  if (role === "kasir") return "Kasir";
  if (role === "admin") return "Admin";
  return role;
}

export default function AbsensiAdminPage() {
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [stafList, setStafList] = useState<StafItem[]>([]);

  // Form Jadwal Kerja (Section A)
  const [hariKerja, setHariKerja] = useState<number[]>([1, 2, 3, 4, 5, 6, 7]);
  const [jamMulai, setJamMulai] = useState("");
  const [toleransiMenit, setToleransiMenit] = useState("");
  const [savingJadwal, setSavingJadwal] = useState(false);
  const [jadwalMessage, setJadwalMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Jadwal tersimpan yang dipakai Section B & C
  const [savedJadwal, setSavedJadwal] = useState<JadwalTersimpan>({
    hariKerja: [1, 2, 3, 4, 5, 6, 7],
    jamMulai: "",
    toleransiMenit: "",
  });

  // Rekap Harian (Section B)
  const [tanggalHarian, setTanggalHarian] = useState(() => tanggalHariIniWITA());
  const [absensiHarian, setAbsensiHarian] = useState<Absensi[]>([]);
  const [loadingHarian, setLoadingHarian] = useState(false);
  const [errorHarian, setErrorHarian] = useState<string | null>(null);

  // Rekap Bulanan (Section C)
  const [bulanRekap, setBulanRekap] = useState(() => tanggalHariIniWITA().slice(0, 7));
  const [absensiBulanan, setAbsensiBulanan] = useState<Absensi[]>([]);
  const [loadingBulanan, setLoadingBulanan] = useState(false);
  const [errorBulanan, setErrorBulanan] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadInitial() {
      setLoading(true);
      try {
        const prof = await getMyProfile();
        if (cancelled) return;
        setProfile(prof);
        if (prof?.role !== "super") {
          setLoading(false);
          return;
        }

        const [settings, daftarStaf] = await Promise.all([
          getSettings(),
          getDaftarStaf(),
        ]);
        if (cancelled) return;

        const parsedHari = parseHariKerja(settings.AbsenHariKerja);
        const savedJam = settings.AbsenJamMulai || "";
        const savedTol = settings.AbsenToleransiMenit || "";

        setHariKerja(parsedHari);
        setJamMulai(savedJam);
        setToleransiMenit(savedTol);
        setSavedJadwal({
          hariKerja: parsedHari,
          jamMulai: savedJam,
          toleransiMenit: savedTol,
        });

        setStafList(daftarStaf.filter((s) => s.role !== "super"));
      } catch (err) {
        console.error(err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadInitial();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (profile?.role !== "super") return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggalHarian)) {
      setAbsensiHarian([]);
      return;
    }

    let cancelled = false;
    async function loadHarian() {
      setLoadingHarian(true);
      setErrorHarian(null);
      try {
        const rows = await getAbsensiRentang(tanggalHarian, tanggalHarian);
        if (!cancelled) setAbsensiHarian(rows);
      } catch (err) {
        console.error(err);
        if (!cancelled) setErrorHarian("Gagal memuat rekap harian.");
      } finally {
        if (!cancelled) setLoadingHarian(false);
      }
    }
    loadHarian();
    return () => {
      cancelled = true;
    };
  }, [profile?.role, tanggalHarian]);

  useEffect(() => {
    if (profile?.role !== "super") return;
    const rentang = getRentangBulan(bulanRekap);
    if (!rentang) {
      setAbsensiBulanan([]);
      return;
    }

    const { dari, sampai } = rentang;
    let cancelled = false;
    async function loadBulanan() {
      setLoadingBulanan(true);
      setErrorBulanan(null);
      try {
        const rows = await getAbsensiRentang(dari, sampai);
        if (!cancelled) setAbsensiBulanan(rows);
      } catch (err) {
        console.error(err);
        if (!cancelled) setErrorBulanan("Gagal memuat rekap bulanan.");
      } finally {
        if (!cancelled) setLoadingBulanan(false);
      }
    }
    loadBulanan();
    return () => {
      cancelled = true;
    };
  }, [profile?.role, bulanRekap]);

  function handleToggleHari(hari: number) {
    setHariKerja((prev) =>
      prev.includes(hari)
        ? prev.filter((h) => h !== hari)
        : [...prev, hari].sort((a, b) => a - b)
    );
  }

  async function handleSimpanJadwal() {
    if (hariKerja.length === 0) {
      setJadwalMessage({ type: "error", text: "Pilih minimal satu hari kerja." });
      return;
    }

    setSavingJadwal(true);
    setJadwalMessage(null);
    const sortedHari = [...hariKerja].sort((a, b) => a - b);
    const hariStr = sortedHari.join(",");
    const nextJam = jamMulai.trim();
    const nextTol = toleransiMenit.trim();

    try {
      await setSetting("AbsenHariKerja", hariStr);
      await setSetting("AbsenJamMulai", nextJam);
      await setSetting("AbsenToleransiMenit", nextTol);

      setSavedJadwal({
        hariKerja: sortedHari,
        jamMulai: nextJam,
        toleransiMenit: nextTol,
      });
      setJadwalMessage({ type: "success", text: "Jadwal kerja berhasil disimpan." });
    } catch (err) {
      console.error(err);
      setJadwalMessage({ type: "error", text: "Gagal menyimpan jadwal kerja. Coba lagi." });
    } finally {
      setSavingJadwal(false);
    }
  }

  if (loading) {
    return <div className="p-6 text-[var(--walnut)]">Memuat...</div>;
  }

  if (profile?.role !== "super") {
    return null;
  }

  const hariTerpilih = getHariNomorWITA(tanggalHarian);
  const bukanHariKerja =
    hariTerpilih !== null && !savedJadwal.hariKerja.includes(hariTerpilih);

  const absensiHarianByUser = new Map<string, Absensi>();
  for (const row of absensiHarian) {
    if (!absensiHarianByUser.has(row.user_id)) {
      absensiHarianByUser.set(row.user_id, row);
    }
  }

  const rekapBulananByUser = new Map<string, { hadir: number; terlambat: number }>();
  for (const row of absensiBulanan) {
    const current = rekapBulananByUser.get(row.user_id) ?? { hadir: 0, terlambat: 0 };
    current.hadir += 1;
    if (isTerlambat(row.jam_masuk, savedJadwal.jamMulai, savedJadwal.toleransiMenit)) {
      current.terlambat += 1;
    }
    rekapBulananByUser.set(row.user_id, current);
  }

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-6 space-y-8 text-[var(--walnut)]">
      <div>
        <Link
          href="/admin/pengaturan"
          className="text-sm text-[var(--rust)] hover:underline inline-flex items-center min-h-[44px] mb-2"
        >
          ← Pengaturan
        </Link>
        <h1 className="font-display text-3xl font-bold text-[var(--forest-dark)] tracking-tight">
          Absensi Karyawan
        </h1>
      </div>

      {/* SECTION A: JADWAL KERJA */}
      <section className="space-y-4 rounded-xl border border-[var(--line)] bg-[var(--white)] p-4 md:p-6">
        <h2 className="font-display text-lg font-semibold text-[var(--forest)]">
          Jadwal Kerja
        </h2>

        {jadwalMessage && (
          <div
            className={`rounded-lg border px-4 py-3 text-sm ${
              jadwalMessage.type === "error"
                ? "border-[var(--red)] bg-[var(--red-tint)] text-[var(--red)]"
                : "border-[var(--forest-tint)] bg-[var(--cream)]"
            }`}
          >
            {jadwalMessage.text}
          </div>
        )}

        <div className="space-y-2">
          <p className="text-sm font-medium">Hari kerja</p>
          <div className="flex flex-wrap gap-3">
            {HARI_KERJA_OPTIONS.map((hari) => {
              const checked = hariKerja.includes(hari.value);
              return (
                <label
                  key={hari.value}
                  className={`flex items-center gap-2 min-h-[44px] rounded-lg border px-3 py-2 text-sm cursor-pointer select-none ${
                    checked
                      ? "border-[var(--forest)] bg-[var(--forest-tint)] text-[var(--forest-dark)] font-medium"
                      : "border-[var(--line)] bg-[var(--white)] text-[var(--walnut-soft)]"
                  }`}
                >
                  <input
                    type="checkbox"
                    value={hari.value}
                    checked={checked}
                    onChange={() => handleToggleHari(hari.value)}
                    className="accent-[var(--forest)]"
                  />
                  <span>{hari.label}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="jam-mulai-kerja"
              className="block text-sm font-medium mb-1"
            >
              Jam mulai kerja (opsional)
            </label>
            <input
              id="jam-mulai-kerja"
              type="time"
              value={jamMulai}
              onChange={(e) => setJamMulai(e.target.value)}
              className="w-full min-h-[44px] rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="toleransi-terlambat"
              className="block text-sm font-medium mb-1"
            >
              Toleransi terlambat, menit (opsional)
            </label>
            <input
              id="toleransi-terlambat"
              type="number"
              min={0}
              value={toleransiMenit}
              onChange={(e) => setToleransiMenit(e.target.value)}
              className="w-full min-h-[44px] rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <p className="text-xs text-[var(--walnut-soft)]">
          Kosongkan jam mulai jika belum ingin menandai keterlambatan. Toleransi kosong dianggap 0 menit.
        </p>

        <button
          type="button"
          onClick={handleSimpanJadwal}
          disabled={savingJadwal}
          className="min-h-[44px] rounded-lg bg-[var(--forest)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--forest-dark)] disabled:opacity-60"
        >
          {savingJadwal ? "Menyimpan..." : "Simpan Jadwal"}
        </button>
      </section>

      {/* SECTION B: REKAP HARIAN */}
      <section className="space-y-4 rounded-xl border border-[var(--line)] bg-[var(--white)] p-4 md:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h2 className="font-display text-lg font-semibold text-[var(--forest)]">
            Rekap Harian
          </h2>
          <input
            type="date"
            aria-label="Tanggal rekap harian"
            value={tanggalHarian}
            onChange={(e) => setTanggalHarian(e.target.value)}
            className="min-h-[44px] rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2 text-sm"
          />
        </div>

        {bukanHariKerja && (
          <p className="text-xs text-[var(--amber)]">
            Bukan hari kerja menurut jadwal.
          </p>
        )}

        {errorHarian && (
          <p className="text-sm text-[var(--red)]">{errorHarian}</p>
        )}

        {stafList.length === 0 ? (
          <p className="text-sm text-[var(--walnut-soft)]">
            Belum ada kasir atau admin.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--line)] text-xs text-[var(--walnut-soft)]">
                  <th className="py-2 pr-4 font-medium">Nama</th>
                  <th className="py-2 pr-4 font-medium">Peran</th>
                  <th className="py-2 pr-4 font-medium">Masuk</th>
                  <th className="py-2 pr-4 font-medium">Pulang</th>
                  <th className="py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {stafList.map((staf) => {
                  const row = absensiHarianByUser.get(staf.id);
                  const masuk = row ? formatJamWITA(row.jam_masuk) : "—";
                  const pulang = row?.jam_pulang ? formatJamWITA(row.jam_pulang) : "—";

                  let statusLabel = "Belum absen";
                  let statusClass = "bg-[var(--line)] text-[var(--walnut-soft)]";
                  if (row) {
                    if (
                      isTerlambat(
                        row.jam_masuk,
                        savedJadwal.jamMulai,
                        savedJadwal.toleransiMenit
                      )
                    ) {
                      statusLabel = "Terlambat";
                      statusClass = "bg-[var(--red-tint)] text-[var(--red)]";
                    } else {
                      statusLabel = "Hadir";
                      statusClass = "bg-[var(--green-tint)] text-[var(--green-ok)]";
                    }
                  }

                  return (
                    <tr key={staf.id}>
                      <td className="py-2.5 pr-4 font-medium">{staf.nama}</td>
                      <td className="py-2.5 pr-4 text-[var(--walnut-soft)]">
                        {formatPeran(staf.role)}
                      </td>
                      <td className="py-2.5 pr-4 font-mono">{masuk}</td>
                      <td className="py-2.5 pr-4 font-mono">{pulang}</td>
                      <td className="py-2.5">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${statusClass}`}
                        >
                          {loadingHarian ? "..." : statusLabel}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* SECTION C: REKAP BULANAN */}
      <section className="space-y-4 rounded-xl border border-[var(--line)] bg-[var(--white)] p-4 md:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h2 className="font-display text-lg font-semibold text-[var(--forest)]">
            Rekap Bulanan
          </h2>
          <input
            type="month"
            aria-label="Bulan rekap bulanan"
            value={bulanRekap}
            onChange={(e) => setBulanRekap(e.target.value)}
            className="min-h-[44px] rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2 text-sm"
          />
        </div>

        <p className="text-xs text-[var(--walnut-soft)]">
          Keterlambatan dihitung dari jam mulai dan toleransi yang tersimpan sekarang.
        </p>

        {errorBulanan && (
          <p className="text-sm text-[var(--red)]">{errorBulanan}</p>
        )}

        {stafList.length === 0 ? (
          <p className="text-sm text-[var(--walnut-soft)]">
            Belum ada kasir atau admin.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--line)] text-xs text-[var(--walnut-soft)]">
                  <th className="py-2 pr-4 font-medium">Nama</th>
                  <th className="py-2 pr-4 font-medium">Hari Hadir</th>
                  <th className="py-2 font-medium">Terlambat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {stafList.map((staf) => {
                  const stats = rekapBulananByUser.get(staf.id) ?? {
                    hadir: 0,
                    terlambat: 0,
                  };
                  return (
                    <tr key={staf.id}>
                      <td className="py-2.5 pr-4 font-medium">{staf.nama}</td>
                      <td className="py-2.5 pr-4 font-mono">
                        {loadingBulanan ? "..." : stats.hadir}
                      </td>
                      <td className="py-2.5 font-mono">
                        {loadingBulanan ? "..." : stats.terlambat}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
