import { hariIniWita, toWita } from "@/lib/laporan";
import type { RingkasanBulanan } from "@/lib/ringkasan";
import { buatKesimpulan } from "@/lib/ekspor/kesimpulan";
import { paletDariTema } from "@/lib/ekspor/palet";
import type { InfoToko } from "@/lib/ekspor/xlsx-laporan";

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

function formatWaktuCetakWita(): string {
  const w = toWita(new Date().toISOString());
  const bln = BULAN_SINGKAT[w.bulan - 1] ?? "";
  const tgl = String(w.tanggal).padStart(2, "0");
  const jam = String(w.jam).padStart(2, "0");
  const mnt = String(w.menit).padStart(2, "0");
  return `${tgl} ${bln} ${w.tahun} ${jam}:${mnt} WITA`;
}

export async function buatPdfLaporanBulanan(
  r: RingkasanBulanan,
  toko: InfoToko,
  themeColor?: string,
  logoDataUrl: string | null = null
): Promise<Blob> {
  const [{ pdf }, { default: LaporanPdf }] = await Promise.all([
    import("@react-pdf/renderer"),
    import("@/components/ekspor/pdf/LaporanPdf"),
  ]);

  const hariIni = hariIniWita();
  const bulanSekarang = hariIni.slice(0, 7);
  const kesimpulan = buatKesimpulan(r, {
    berjalan: r.bulanKey === bulanSekarang,
    tanggalHariIni: hariIni,
  });
  const palet = paletDariTema(themeColor);
  const dibuat = formatWaktuCetakWita();

  const elemen = (
    <LaporanPdf
      r={r}
      toko={toko}
      logoDataUrl={logoDataUrl}
      palet={palet}
      kesimpulan={kesimpulan}
      dibuat={dibuat}
    />
  );

  return pdf(elemen).toBlob();
}
