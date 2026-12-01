import { createClient as createBrowserClient } from "@/lib/supabase/client";
import type { JenisBackupLog } from "@/lib/types";

export type BackupTerakhir = {
  backupLengkap: string | null;
  laporan: {
    jenis: string;
    waktu: string;
    keterangan: string | null;
  } | null;
};

export async function catatBackup(
  jenis: JenisBackupLog,
  keterangan?: string
): Promise<void> {
  try {
    const supabase = createBrowserClient();
    const { data: userData } = await supabase.auth.getUser();
    const payload: {
      jenis: JenisBackupLog;
      keterangan: string | null;
      dibuat_oleh?: string;
    } = {
      jenis,
      keterangan: keterangan ?? null,
    };
    if (userData?.user?.id) {
      payload.dibuat_oleh = userData.user.id;
    }
    const { error } = await supabase.from("backup_log").insert(payload);
    if (error) {
      console.warn("Gagal mencatat log backup:", error);
    }
  } catch (err) {
    console.warn("Gagal mencatat log backup:", err);
  }
}

export async function getBackupTerakhir(): Promise<BackupTerakhir> {
  try {
    const supabase = createBrowserClient();
    const [resBackup, resLaporan] = await Promise.all([
      supabase
        .from("backup_log")
        .select("waktu")
        .eq("jenis", "backup_lengkap")
        .order("waktu", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("backup_log")
        .select("jenis, waktu, keterangan")
        .in("jenis", ["laporan_xlsx", "laporan_pdf", "laporan_png"])
        .order("waktu", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    const backupLengkap =
      !resBackup.error && resBackup.data?.waktu
        ? String(resBackup.data.waktu)
        : null;

    const laporan =
      !resLaporan.error && resLaporan.data?.waktu
        ? {
            jenis: String(resLaporan.data.jenis),
            waktu: String(resLaporan.data.waktu),
            keterangan:
              resLaporan.data.keterangan !== null &&
              resLaporan.data.keterangan !== undefined
                ? String(resLaporan.data.keterangan)
                : null,
          }
        : null;

    return { backupLengkap, laporan };
  } catch {
    return { backupLengkap: null, laporan: null };
  }
}
