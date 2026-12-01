export function unduhBlob(blob: Blob, namaFile: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = namaFile;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}

export function bersihkanNamaFile(teks: string): string {
  const bersih = teks
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return bersih || "Warung";
}

export function namaFileLaporanXlsx(namaToko: string, bulanKey: string): string {
  return `Laporan_${bersihkanNamaFile(namaToko)}_${bulanKey}.xlsx`;
}

export function namaFileLaporanPdf(namaToko: string, bulanKey: string): string {
  return `Laporan_${bersihkanNamaFile(namaToko)}_${bulanKey}.pdf`;
}

export function namaFileLaporanPng(namaToko: string, bulanKey: string): string {
  return `Laporan_${bersihkanNamaFile(namaToko)}_${bulanKey}.png`;
}

export function namaFileBackupXlsx(namaToko: string, tanggalWita: string): string {
  return `Backup_Lengkap_${bersihkanNamaFile(namaToko)}_${tanggalWita}.xlsx`;
}
