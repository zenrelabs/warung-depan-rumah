"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getMyProfile } from "@/lib/queries";
import { getBackupTerakhir } from "@/lib/ekspor/log-backup";
import {
  cekPengingatBackup,
  type HasilPengingatBackup,
} from "@/lib/ekspor/pengingat";

export default function PengingatBackup() {
  const [pengingat, setPengingat] = useState<HasilPengingatBackup | null>(null);

  useEffect(() => {
    let aktif = true;
    async function muat() {
      try {
        const profil = await getMyProfile();
        if (!aktif || profil?.role !== "super") return;

        const terakhir = await getBackupTerakhir();
        if (!aktif) return;

        const hasil = cekPengingatBackup({
          sekarangIso: new Date().toISOString(),
          backupLengkapTerakhirIso: terakhir.backupLengkap,
        });
        if (aktif) {
          setPengingat(hasil);
        }
      } catch {
        if (aktif) {
          setPengingat(null);
        }
      }
    }
    muat();
    return () => {
      aktif = false;
    };
  }, []);

  if (!pengingat) return null;

  return (
    <div className="rounded-2xl border border-[var(--amber)] bg-[var(--amber-tint)] p-4 text-sm text-[var(--walnut)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <p className="font-medium leading-relaxed">{pengingat.pesan}</p>
      <Link
        href="/admin/pengaturan/backup"
        className="inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded-xl bg-[var(--amber)] text-white text-xs sm:text-sm font-semibold hover:opacity-90 shrink-0"
      >
        Buka Laporan &amp; Backup
      </Link>
    </div>
  );
}
