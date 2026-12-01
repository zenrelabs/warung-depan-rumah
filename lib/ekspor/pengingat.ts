import {
  bulanLabel,
  geserBulanKey,
  jumlahHariDalamBulan,
  toWita,
} from "@/lib/laporan";

export type HasilPengingatBackup = {
  jenis: "akhir_bulan" | "bulan_lalu";
  label: string;
  pesan: string;
};

export function cekPengingatBackup(input: {
  sekarangIso: string;
  backupLengkapTerakhirIso: string | null;
}): HasilPengingatBackup | null {
  const { sekarangIso, backupLengkapTerakhirIso } = input;
  if (!sekarangIso || Number.isNaN(new Date(sekarangIso).getTime())) {
    return null;
  }

  const sekarangWita = toWita(sekarangIso);

  let targetBulanKey: string;
  let jenis: "akhir_bulan" | "bulan_lalu";

  if (sekarangWita.tanggal <= 5) {
    targetBulanKey = geserBulanKey(sekarangWita.bulanKey, -1);
    jenis = "bulan_lalu";
  } else {
    const hariTerakhir = jumlahHariDalamBulan(sekarangWita.bulanKey);
    const tglMulai = hariTerakhir - 2;
    if (sekarangWita.tanggal < tglMulai) {
      return null;
    }
    targetBulanKey = sekarangWita.bulanKey;
    jenis = "akhir_bulan";
  }

  const hariTerakhirTarget = jumlahHariDalamBulan(targetBulanKey);
  const tglMulaiJendela = hariTerakhirTarget - 2;
  const mulaiJendelaHariKey = `${targetBulanKey}-${String(tglMulaiJendela).padStart(2, "0")}`;

  if (
    backupLengkapTerakhirIso &&
    !Number.isNaN(new Date(backupLengkapTerakhirIso).getTime())
  ) {
    const backupWita = toWita(backupLengkapTerakhirIso);
    if (backupWita.hariKey >= mulaiJendelaHariKey) {
      return null;
    }
  }

  const label = bulanLabel(targetBulanKey);
  const pesan =
    jenis === "akhir_bulan"
      ? `Akhir bulan sudah dekat. Unduh Backup Lengkap dan laporan ${label} sekarang.`
      : `Laporan ${label} sudah siap dan backup bulanan belum diunduh.`;

  return {
    jenis,
    label,
    pesan,
  };
}
