"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { getMyProfile } from "@/lib/queries";
import {
  bulanKeyDariDate,
  bulanLabel,
  geserBulanKey,
  hariIniWita,
  toWita,
} from "@/lib/laporan";
import { buatRingkasanBulanan } from "@/lib/ringkasan";
import {
  ORDER_COLUMNS_NO_TOKEN,
  ambilDataBackup,
  ambilSemuaBaris,
} from "@/lib/ekspor/ambil-data";
import { buatXlsxLaporanBulanan, type InfoToko } from "@/lib/ekspor/xlsx-laporan";
import { buatXlsxBackupLengkap } from "@/lib/ekspor/xlsx-backup";
import { buatPdfLaporanBulanan } from "@/lib/ekspor/pdf-laporan";
import { buatPngLaporanBulanan } from "@/lib/ekspor/png-laporan";
import { muatLogoPng } from "@/lib/ekspor/logo";
import {
  catatBackup,
  getBackupTerakhir,
  type BackupTerakhir,
} from "@/lib/ekspor/log-backup";
import {
  namaFileBackupXlsx,
  namaFileLaporanPdf,
  namaFileLaporanPng,
  namaFileLaporanXlsx,
  unduhBlob,
} from "@/lib/ekspor/unduh";
import SectionCard from "@/components/laporan/SectionCard";
import type {
  AdminProfile,
  Expense,
  MenuModalMap,
  Order,
  OrderModalMap,
  Settings,
} from "@/lib/types";

const BULAN_MULAI = "2026-09";

const BULAN_SINGKAT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

function formatWaktuLogWita(iso: string): string {
  const w = toWita(iso);
  const bln = BULAN_SINGKAT[w.bulan - 1] ?? "";
  return `${String(w.tanggal).padStart(2, "0")} ${bln} ${w.tahun} ${String(w.jam).padStart(2, "0")}:${String(w.menit).padStart(2, "0")} WITA`;
}

function labelJenisLaporan(jenis: string): string {
  if (jenis === "laporan_xlsx") return "Spreadsheet (XLSX)";
  if (jenis === "laporan_pdf") return "PDF";
  if (jenis === "laporan_png") return "Gambar (PNG)";
  return jenis;
}

function formatKeteranganBulan(keterangan: string | null): string {
  if (!keterangan) return "";
  return /^\d{4}-\d{2}$/.test(keterangan) ? bulanLabel(keterangan) : keterangan;
}

function ekstrakInfoToko(settingsList: { key: string; value: string | null }[]): {
  toko: InfoToko;
  themeColor?: string;
  logoUrl?: string;
} {
  const s: Settings = {};
  for (const row of settingsList) {
    (s as Record<string, string>)[row.key] = row.value ?? "";
  }
  return {
    toko: {
      nama: s.StoreName || "Warung Depan Rumah",
      alamat: s.StoreAddress || undefined,
      telepon: s.StorePhone || undefined,
      instagram: s.StoreIG || undefined,
    },
    themeColor: s.ThemeColor || undefined,
    logoUrl: s.StoreLogoUrl || undefined,
  };
}

async function muatDataLaporanBulanan(bulanKey: string) {
  const [orders, expenses, menuModalRows, orderModalRows, settingsRows] =
    await Promise.all([
      ambilSemuaBaris<Order>("orders", ORDER_COLUMNS_NO_TOKEN, [
        { kolom: "created_at", ascending: false },
        { kolom: "id", ascending: false },
      ]),
      ambilSemuaBaris<Expense>("expenses", "*", [
        { kolom: "tanggal", ascending: false },
        { kolom: "id", ascending: false },
      ]),
      ambilSemuaBaris<{ menu_id: number; harga_modal: number | null }>(
        "menu_modal",
        "menu_id, harga_modal",
        [{ kolom: "menu_id", ascending: true }]
      ),
      ambilSemuaBaris<{ order_id: number; modal_per_item: Record<string, number> | null }>(
        "order_modal",
        "order_id, modal_per_item",
        [{ kolom: "order_id", ascending: true }]
      ),
      ambilSemuaBaris<{ key: string; value: string | null }>(
        "settings",
        "key, value",
        [{ kolom: "key", ascending: true }]
      ),
    ]);

  const menuModalMap: MenuModalMap = {};
  for (const row of menuModalRows) {
    if (row.harga_modal !== null && row.harga_modal !== undefined) {
      menuModalMap[Number(row.menu_id)] = Number(row.harga_modal);
    }
  }

  const orderModalMap: OrderModalMap = {};
  for (const row of orderModalRows) {
    if (row.modal_per_item && typeof row.modal_per_item === "object") {
      orderModalMap[Number(row.order_id)] = row.modal_per_item;
    }
  }

  const { toko, themeColor, logoUrl } = ekstrakInfoToko(settingsRows);
  const ringkasan = buatRingkasanBulanan({
    orders,
    expenses,
    menuModalMap,
    orderModalMap,
    bulanKey,
    bulanMulai: BULAN_MULAI,
  });

  return { ringkasan, toko, themeColor, logoUrl };
}

export default function BackupDanLaporanPage() {
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const currentMonthKey = useMemo(() => bulanKeyDariDate(new Date()), []);
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonthKey);

  const [unduhLaporanLoading, setUnduhLaporanLoading] = useState(false);
  const [unduhPdfLoading, setUnduhPdfLoading] = useState(false);
  const [unduhPngLoading, setUnduhPngLoading] = useState(false);
  const [unduhBackupLoading, setUnduhBackupLoading] = useState(false);
  const [pesanError, setPesanError] = useState<string | null>(null);
  const [pesanSukses, setPesanSukses] = useState<string | null>(null);
  const [ringkasanBackup, setRingkasanBackup] = useState<Record<string, number> | null>(null);
  const [logTerakhir, setLogTerakhir] = useState<BackupTerakhir>({
    backupLengkap: null,
    laporan: null,
  });

  const monthOptions = useMemo(() => {
    const opts: string[] = [];
    let cur = BULAN_MULAI;
    while (cur <= currentMonthKey) {
      opts.push(cur);
      cur = geserBulanKey(cur, 1);
    }
    return opts.reverse();
  }, [currentMonthKey]);

  async function segarkanLogTerakhir() {
    const data = await getBackupTerakhir();
    setLogTerakhir(data);
  }

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("bulan");
    if (param && /^\d{4}-\d{2}$/.test(param) && monthOptions.includes(param)) {
      setSelectedMonth(param);
    }
  }, [monthOptions]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const prof = await getMyProfile();
        setProfile(prof);
        if (prof?.role === "super") {
          await segarkanLogTerakhir();
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleUnduhLaporanXlsx() {
    setUnduhLaporanLoading(true);
    setPesanError(null);
    setPesanSukses(null);
    try {
      const { ringkasan, toko, themeColor } = await muatDataLaporanBulanan(selectedMonth);
      const blob = await buatXlsxLaporanBulanan(ringkasan, toko, themeColor);
      unduhBlob(blob, namaFileLaporanXlsx(toko.nama, selectedMonth));
      setPesanSukses(`Laporan ${bulanLabel(selectedMonth)} berhasil diunduh.`);
      await catatBackup("laporan_xlsx", selectedMonth);
      await segarkanLogTerakhir();
    } catch (err) {
      console.error(err);
      setPesanError(
        "Gagal menyiapkan laporan bulanan: " +
          ((err as { message?: string })?.message || "Coba lagi.")
      );
    } finally {
      setUnduhLaporanLoading(false);
    }
  }

  async function handleUnduhLaporanPdf() {
    setUnduhPdfLoading(true);
    setPesanError(null);
    setPesanSukses(null);
    try {
      const { ringkasan, toko, themeColor, logoUrl } =
        await muatDataLaporanBulanan(selectedMonth);
      const logoDataUrl = await muatLogoPng(logoUrl);
      const blob = await buatPdfLaporanBulanan(ringkasan, toko, themeColor, logoDataUrl);
      unduhBlob(blob, namaFileLaporanPdf(toko.nama, selectedMonth));
      setPesanSukses(`Laporan PDF ${bulanLabel(selectedMonth)} berhasil diunduh.`);
      await catatBackup("laporan_pdf", selectedMonth);
      await segarkanLogTerakhir();
    } catch (err) {
      console.error(err);
      setPesanError(
        "Gagal menyiapkan laporan PDF: " +
          ((err as { message?: string })?.message || "Coba lagi.")
      );
    } finally {
      setUnduhPdfLoading(false);
    }
  }

  async function handleUnduhLaporanPng() {
    setUnduhPngLoading(true);
    setPesanError(null);
    setPesanSukses(null);
    try {
      const { ringkasan, toko, themeColor, logoUrl } =
        await muatDataLaporanBulanan(selectedMonth);
      const logoDataUrl = await muatLogoPng(logoUrl);
      const blob = await buatPngLaporanBulanan(ringkasan, toko, themeColor, logoDataUrl);
      unduhBlob(blob, namaFileLaporanPng(toko.nama, selectedMonth));
      setPesanSukses(`Gambar laporan ${bulanLabel(selectedMonth)} berhasil diunduh.`);
      await catatBackup("laporan_png", selectedMonth);
      await segarkanLogTerakhir();
    } catch (err) {
      console.error(err);
      setPesanError(
        "Gagal menyiapkan gambar laporan PNG: " +
          ((err as { message?: string })?.message || "Coba lagi.")
      );
    } finally {
      setUnduhPngLoading(false);
    }
  }

  async function handleUnduhBackupXlsx() {
    setUnduhBackupLoading(true);
    setPesanError(null);
    setPesanSukses(null);
    try {
      const data = await ambilDataBackup();
      const { toko, themeColor, logoUrl } = ekstrakInfoToko(data.settings);
      const logoDataUrl = await muatLogoPng(logoUrl);
      const { blob, jumlah } = await buatXlsxBackupLengkap(
        data,
        toko,
        themeColor,
        logoDataUrl
      );
      unduhBlob(blob, namaFileBackupXlsx(toko.nama, hariIniWita()));
      setRingkasanBackup(jumlah);
      setPesanSukses("Backup lengkap berhasil diunduh.");
      const ringkasanKet = Object.entries(jumlah)
        .map(([nama, jml]) => `${nama}: ${jml}`)
        .join(", ");
      await catatBackup("backup_lengkap", ringkasanKet);
      await segarkanLogTerakhir();
    } catch (err) {
      console.error(err);
      setPesanError(
        "Gagal menyiapkan backup lengkap: " +
          ((err as { message?: string })?.message || "Coba lagi.")
      );
    } finally {
      setUnduhBackupLoading(false);
    }
  }

  if (loading) {
    return <div className="p-6 text-[var(--walnut)]">Memuat...</div>;
  }

  if (profile?.role !== "super") {
    return (
      <div className="max-w-md mx-auto p-6 text-center space-y-3 text-[var(--walnut)]">
        <h1 className="font-display text-xl font-bold text-[var(--forest)]">
          Khusus Super Admin
        </h1>
        <p className="text-sm text-[var(--walnut-soft)]">
          Halaman Laporan &amp; Backup hanya bisa diakses oleh Super Admin.
        </p>
        <Link
          href="/admin/pengaturan"
          className="inline-flex items-center min-h-[44px] mt-2 text-sm font-semibold text-[var(--rust)] hover:underline"
        >
          ← Pengaturan
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto p-4 md:p-6 space-y-6 text-[var(--walnut)]">
      <div>
        <Link
          href="/admin/pengaturan"
          className="text-sm text-[var(--rust)] hover:underline inline-flex items-center min-h-[44px] mb-2"
        >
          ← Pengaturan
        </Link>
        <h1 className="font-display text-3xl font-bold text-[var(--forest-dark)] tracking-tight">
          Laporan &amp; Backup
        </h1>
        <p className="text-sm text-[var(--walnut-soft)] mt-1">
          Unduh laporan bulanan tanpa data pelanggan atau backup data lengkap warung
        </p>
      </div>

      {pesanError && (
        <div className="rounded-xl border border-[var(--red)]/40 bg-[var(--red-tint)] text-[var(--red)] px-4 py-3 text-sm font-semibold">
          {pesanError}
        </div>
      )}

      {pesanSukses && (
        <div className="rounded-xl border border-[var(--green-ok)]/40 bg-[var(--green-tint)] text-[var(--green-ok)] px-4 py-3 text-sm font-semibold">
          {pesanSukses}
        </div>
      )}

      <SectionCard
        title="Laporan Bulanan"
        subtitle="Laporan ini berisi ringkasan penjualan dan keuangan tanpa data pelanggan."
      >
        <div>
          <label
            htmlFor="pilih-bulan-ekspor"
            className="block text-xs font-bold text-[var(--walnut-soft)] mb-1.5"
          >
            Pilih Bulan
          </label>
          <select
            id="pilih-bulan-ekspor"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="w-full min-h-[44px] rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2.5 text-base md:text-sm font-medium"
          >
            {monthOptions.map((mk) => (
              <option key={mk} value={mk}>
                {bulanLabel(mk)}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={handleUnduhLaporanXlsx}
            disabled={
              unduhLaporanLoading ||
              unduhPdfLoading ||
              unduhPngLoading ||
              unduhBackupLoading
            }
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--forest)] text-white text-sm font-semibold hover:bg-[var(--forest-dark)] disabled:opacity-50"
          >
            {unduhLaporanLoading ? "Menyiapkan..." : "Spreadsheet (XLSX)"}
          </button>

          <button
            type="button"
            onClick={handleUnduhLaporanPdf}
            disabled={
              unduhLaporanLoading ||
              unduhPdfLoading ||
              unduhPngLoading ||
              unduhBackupLoading
            }
            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[var(--forest)] bg-[var(--white)] text-[var(--forest)] text-sm font-semibold hover:bg-[var(--cream-alt)] disabled:opacity-50"
          >
            {unduhPdfLoading ? "Menyiapkan..." : "PDF"}
          </button>

          <button
            type="button"
            onClick={handleUnduhLaporanPng}
            disabled={
              unduhLaporanLoading ||
              unduhPdfLoading ||
              unduhPngLoading ||
              unduhBackupLoading
            }
            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[var(--forest)] bg-[var(--white)] text-[var(--forest)] text-sm font-semibold hover:bg-[var(--cream-alt)] disabled:opacity-50"
          >
            {unduhPngLoading ? "Menyiapkan..." : "Gambar (PNG)"}
          </button>
        </div>

        {logTerakhir.laporan && (
          <p className="text-xs text-[var(--walnut-soft)]">
            {`Terakhir diunduh: ${labelJenisLaporan(logTerakhir.laporan.jenis)}${
              logTerakhir.laporan.keterangan
                ? ` ${formatKeteranganBulan(logTerakhir.laporan.keterangan)}`
                : ""
            } pada ${formatWaktuLogWita(logTerakhir.laporan.waktu)}`}
          </p>
        )}
      </SectionCard>

      <SectionCard
        title="Backup Lengkap"
        subtitle="Berisi seluruh data mentah termasuk data pelanggan, gaji karyawan, absensi, dan keuangan."
      >
        <div className="rounded-xl border border-[var(--amber)]/40 bg-[var(--amber-tint)] text-[var(--amber)] px-3.5 py-2.5 text-xs font-semibold">
          Peringatan: Simpan file backup di tempat pribadi yang aman dan jangan dibagikan kepada pihak lain.
        </div>

        <button
          type="button"
          onClick={handleUnduhBackupXlsx}
          disabled={
            unduhBackupLoading ||
            unduhLaporanLoading ||
            unduhPdfLoading ||
            unduhPngLoading
          }
          className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--rust)] text-white text-sm font-semibold hover:bg-[var(--rust-dark)] disabled:opacity-50"
        >
          {unduhBackupLoading ? "Menyiapkan..." : "Unduh Backup Lengkap (XLSX)"}
        </button>

        <p className="text-xs text-[var(--walnut-soft)]">
          {logTerakhir.backupLengkap
            ? `Backup terakhir: ${formatWaktuLogWita(logTerakhir.backupLengkap)}`
            : "Backup terakhir: Belum pernah"}
        </p>

        {ringkasanBackup && (
          <div className="rounded-xl border border-[var(--line)] bg-[var(--cream)] px-3.5 py-2.5 text-xs text-[var(--walnut-soft)]">
            <span className="font-semibold text-[var(--walnut)]">Jumlah baris per lembar: </span>
            {Object.entries(ringkasanBackup)
              .map(([nama, jml]) => `${nama} ${jml}`)
              .join(", ")}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
