"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getMyProfile } from "@/lib/queries";
import type { AdminProfile } from "@/lib/types";

function ChevronRight() {
  return (
    <svg
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="flex-shrink-0 text-[var(--walnut-soft)]"
    >
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}

export default function PengaturanPage() {
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const prof = await getMyProfile();
      setProfile(prof);
      setLoading(false);
    }
    load();
  }, []);

  if (loading) {
    return <div className="p-6 text-[var(--walnut)]">Memuat...</div>;
  }

  if (!profile) {
    return null;
  }

  const isSuper = profile.role === "super";
  const isAdminOrSuper = profile.role === "super" || profile.role === "admin";
  const isKasir = profile.role === "kasir";

  return (
    <div className="max-w-2xl mx-auto p-4 md:p-6 space-y-8 text-[var(--walnut)]">
      <h1 className="font-display text-3xl font-bold text-[var(--forest-dark)] tracking-tight">
        Pengaturan
      </h1>

      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--walnut-soft)] mb-2">
          Akun dan Tampilan
        </p>
        <div className="rounded-xl border border-[var(--line)] bg-[var(--white)] divide-y divide-[var(--line)] overflow-hidden">
          <Link
            href="/admin/pengaturan/akun"
            className="flex items-center justify-between gap-3 px-4 py-3.5 min-h-[56px] hover:bg-[var(--cream-alt)]"
          >
            <div>
              <p className="text-sm font-semibold">Akun</p>
              <p className="text-xs text-[var(--walnut-soft)]">
                Profil, ganti password, keluar
              </p>
            </div>
            <ChevronRight />
          </Link>
          <Link
            href="/admin/pengaturan/tampilan"
            className="flex items-center justify-between gap-3 px-4 py-3.5 min-h-[56px] hover:bg-[var(--cream-alt)]"
          >
            <div>
              <p className="text-sm font-semibold">Tampilan</p>
              <p className="text-xs text-[var(--walnut-soft)]">
                {isKasir
                  ? "Mode terang/gelap dan ukuran font"
                  : "Mode terang/gelap, warna tema, ukuran font"}
              </p>
            </div>
            <ChevronRight />
          </Link>
        </div>
      </div>

      {isAdminOrSuper && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--walnut-soft)] mb-2">
            Toko
          </p>
          <div className="rounded-xl border border-[var(--line)] bg-[var(--white)] divide-y divide-[var(--line)] overflow-hidden">
            <Link
              href="/admin/pengaturan/toko"
              className="flex items-center justify-between gap-3 px-4 py-3.5 min-h-[56px] hover:bg-[var(--cream-alt)]"
            >
              <div>
                <p className="text-sm font-semibold">Identitas Toko</p>
                <p className="text-xs text-[var(--walnut-soft)]">
                  Logo, nama, alamat, WhatsApp, Instagram
                </p>
              </div>
              <ChevronRight />
            </Link>
            <Link
              href="/admin/pengaturan/operasional"
              className="flex items-center justify-between gap-3 px-4 py-3.5 min-h-[56px] hover:bg-[var(--cream-alt)]"
            >
              <div>
                <p className="text-sm font-semibold">Operasional</p>
                <p className="text-xs text-[var(--walnut-soft)]">
                  Buka/tutup warung, pesan di luar jam
                </p>
              </div>
              <ChevronRight />
            </Link>
          </div>
        </div>
      )}

      {isSuper && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--walnut-soft)] mb-2">
            Karyawan
          </p>
          <div className="rounded-xl border border-[var(--line)] bg-[var(--white)] divide-y divide-[var(--line)] overflow-hidden">
            <Link
              href="/admin/absensi"
              className="flex items-center justify-between gap-3 px-4 py-3.5 min-h-[56px] hover:bg-[var(--cream-alt)]"
            >
              <div>
                <p className="text-sm font-semibold">Absensi Karyawan</p>
                <p className="text-xs text-[var(--walnut-soft)]">
                  Jadwal kerja dan rekap absen
                </p>
              </div>
              <ChevronRight />
            </Link>
            <Link
              href="/admin/kasir"
              className="flex items-center justify-between gap-3 px-4 py-3.5 min-h-[56px] hover:bg-[var(--cream-alt)]"
            >
              <div>
                <p className="text-sm font-semibold">Akun Kasir</p>
                <p className="text-xs text-[var(--walnut-soft)]">
                  Buat akun, ganti password, nonaktifkan
                </p>
              </div>
              <ChevronRight />
            </Link>
            <Link
              href="/admin/pengaturan/penggajian"
              className="flex items-center justify-between gap-3 px-4 py-3.5 min-h-[56px] hover:bg-[var(--cream-alt)]"
            >
              <div>
                <p className="text-sm font-semibold">Penggajian</p>
                <p className="text-xs text-[var(--walnut-soft)]">
                  Daftar dan status gaji
                </p>
              </div>
              <ChevronRight />
            </Link>
          </div>
        </div>
      )}

      {isSuper && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--walnut-soft)] mb-2">
            Data dan Backup
          </p>
          <div className="rounded-xl border border-[var(--line)] bg-[var(--white)] divide-y divide-[var(--line)] overflow-hidden">
            <Link
              href="/admin/pengaturan/backup"
              className="flex items-center justify-between gap-3 px-4 py-3.5 min-h-[56px] hover:bg-[var(--cream-alt)]"
            >
              <div>
                <p className="text-sm font-semibold">Laporan &amp; Backup</p>
                <p className="text-xs text-[var(--walnut-soft)]">
                  Unduh laporan bulanan dan backup data lengkap
                </p>
              </div>
              <ChevronRight />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
