import { hariIniWita, toWita } from "@/lib/laporan";
import type { RingkasanBulanan } from "@/lib/ringkasan";
import { buatKalimatRingkas, buatKesimpulan } from "@/lib/ekspor/kesimpulan";
import { paletDariTema } from "@/lib/ekspor/palet";
import { buatSvgLaporanBulanan } from "@/lib/ekspor/svg-laporan";
import type { InfoToko } from "@/lib/ekspor/xlsx-laporan";

const BATAS_WAKTU_MS = 10000;
const LEBAR_PNG = 2160;
const TINGGI_PNG = 2880;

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

export async function buatPngLaporanBulanan(
  r: RingkasanBulanan,
  toko: InfoToko,
  themeColor?: string,
  logoDataUrl: string | null = null
): Promise<Blob> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    throw new Error("Pembuatan gambar PNG hanya tersedia di browser.");
  }

  const hariIni = hariIniWita();
  const bulanSekarang = hariIni.slice(0, 7);
  const kesimpulan = buatKesimpulan(r, {
    berjalan: r.bulanKey === bulanSekarang,
    tanggalHariIni: hariIni,
  });
  const ringkas = buatKalimatRingkas(r);
  const palet = paletDariTema(themeColor);
  const dibuat = formatWaktuCetakWita();

  const svgString = buatSvgLaporanBulanan({
    r,
    toko,
    logoDataUrl,
    palet,
    kesimpulan,
    ringkas,
    dibuat,
  });

  const svgBlob = new Blob([svgString], {
    type: "image/svg+xml;charset=utf-8",
  });
  const svgUrl = URL.createObjectURL(svgBlob);

  try {
    return await new Promise<Blob>((resolve, reject) => {
      let selesai = false;
      const img = new Image();

      const tutup = (fn: () => void) => {
        if (selesai) return;
        selesai = true;
        window.clearTimeout(timer);
        img.onload = null;
        img.onerror = null;
        fn();
      };

      const timer = window.setTimeout(() => {
        tutup(() =>
          reject(new Error("Waktu render gambar PNG habis. Silakan coba lagi."))
        );
      }, BATAS_WAKTU_MS);

      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = LEBAR_PNG;
          canvas.height = TINGGI_PNG;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            tutup(() => reject(new Error("Canvas browser tidak tersedia.")));
            return;
          }

          ctx.fillStyle = palet.putih;
          ctx.fillRect(0, 0, LEBAR_PNG, TINGGI_PNG);
          ctx.drawImage(img, 0, 0, LEBAR_PNG, TINGGI_PNG);

          canvas.toBlob((blob) => {
            if (blob) {
              tutup(() => resolve(blob));
            } else {
              tutup(() => reject(new Error("Gagal mengonversi laporan ke PNG.")));
            }
          }, "image/png");
        } catch (err) {
          tutup(() =>
            reject(
              err instanceof Error
                ? err
                : new Error("Gagal menggambar laporan PNG.")
            )
          );
        }
      };

      img.onerror = () => {
        tutup(() => reject(new Error("Gagal memuat SVG laporan ke gambar.")));
      };

      img.src = svgUrl;
    });
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}
