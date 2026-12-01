// Catatan: warna hex hanya boleh dipakai di folder lib/ekspor/ dan components/ekspor/
// untuk keperluan dokumen ekspor (Excel/PDF/gambar) yang tidak mendukung CSS variables.

import type { Borders, Row, Worksheet } from "exceljs";
import { toWita } from "@/lib/laporan";

export type PaletTema = {
  aksen: string;
  aksenGelap: string;
  tint: string;
};

export const PALET_TEMA: Record<string, PaletTema> = {
  hijau: {
    aksen: "#2F5233",
    aksenGelap: "#1F3A23",
    tint: "#DCE3D0",
  },
  coklat: {
    aksen: "#7A5236",
    aksenGelap: "#573824",
    tint: "#E6D3BB",
  },
  biru: {
    aksen: "#2A5C8A",
    aksenGelap: "#1B3F63",
    tint: "#D3E2F2",
  },
  merah: {
    aksen: "#9A2F3B",
    aksenGelap: "#6F2029",
    tint: "#EFCDD1",
  },
  ungu: {
    aksen: "#6A4E8C",
    aksenGelap: "#4D3668",
    tint: "#DCCFEC",
  },
};

export const PALET_NETRAL = {
  teks: "#3B2A1E",
  teksLembut: "#6E5A47",
  putih: "#FFFFFF",
  garis: "#E4D9C2",
  zebra: "#F6EFE2",
  hijauNaik: "#3E7A46",
  hijauLatar: "#E4EFE5",
  merahTurun: "#B23A34",
  merahLatar: "#F5E2E1",
  peringatanLatar: "#F3E6C4",
  peringatanTeks: "#B5811E",
} as const;

export type PaletLengkap = ReturnType<typeof paletDariTema>;

export function paletDariTema(themeColor?: string) {
  const key = (themeColor ?? "hijau").toLowerCase().trim();
  const tema = PALET_TEMA[key] ?? PALET_TEMA.hijau;
  return {
    ...tema,
    ...PALET_NETRAL,
  };
}

export function warnaMetodeBayarHex(label: string, palet: PaletLengkap): string {
  const lower = label.trim().toLowerCase();
  if (lower === "cash") return palet.aksen;
  if (lower === "qris") return PALET_TEMA.merah.aksen;
  if (lower.includes("transfer")) return PALET_TEMA.biru.aksen;
  return palet.peringatanTeks;
}

export function hexKeArgb(hex: string): string {
  return "FF" + hex.replace("#", "").toUpperCase();
}

export const FORMAT_RUPIAH = '"Rp" #,##0';
export const FORMAT_PERSEN = "0.0%";
export const FORMAT_ANGKA = "#,##0";
export const FORMAT_TANGGAL = "dd mmm yyyy";
export const FORMAT_WAKTU = "dd mmm yyyy hh:mm";

export function tanggalExcelWita(iso: string, denganJam = false): Date | null {
  if (!iso) return null;
  const ms = new Date(iso).getTime();
  if (Number.isNaN(ms)) return null;
  const w = toWita(iso);
  return denganJam
    ? new Date(Date.UTC(w.tahun, w.bulan - 1, w.tanggal, w.jam, w.menit))
    : new Date(Date.UTC(w.tahun, w.bulan - 1, w.tanggal));
}

export function sekarangExcelWita(): Date {
  const w = toWita(new Date().toISOString());
  return new Date(Date.UTC(w.tahun, w.bulan - 1, w.tanggal, w.jam, w.menit));
}

export function borderTipis(palet: PaletLengkap): Partial<Borders> {
  const argb = hexKeArgb(palet.garis);
  return {
    top: { style: "thin", color: { argb } },
    left: { style: "thin", color: { argb } },
    bottom: { style: "thin", color: { argb } },
    right: { style: "thin", color: { argb } },
  };
}

export function gayaBarisHeader(row: Row, jumlahKolom: number, palet: PaletLengkap) {
  const fillArgb = hexKeArgb(palet.aksen);
  const textArgb = hexKeArgb(palet.putih);
  const borders = borderTipis(palet);
  row.height = 24;
  for (let c = 1; c <= jumlahKolom; c++) {
    const cell = row.getCell(c);
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: fillArgb } };
    cell.font = { name: "Calibri", size: 11, bold: true, color: { argb: textArgb } };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    cell.border = borders;
  }
}

export function gayaBarisData(
  row: Row,
  jumlahKolom: number,
  palet: PaletLengkap,
  zebra = false,
  latarKhusus?: string
) {
  const borders = borderTipis(palet);
  const textArgb = hexKeArgb(palet.teks);
  const fillHex = latarKhusus ?? (zebra ? palet.zebra : undefined);
  row.height = 20;
  for (let c = 1; c <= jumlahKolom; c++) {
    const cell = row.getCell(c);
    if (fillHex) {
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: hexKeArgb(fillHex) },
      };
    }
    if (!cell.font || !cell.font.color) {
      cell.font = { name: "Calibri", size: 10.5, color: { argb: textArgb } };
    }
    cell.border = borders;
    if (!cell.alignment) {
      cell.alignment = { vertical: "middle" };
    }
  }
}

export function gayaBarisTotal(row: Row, jumlahKolom: number, palet: PaletLengkap) {
  const fillArgb = hexKeArgb(palet.tint);
  const textArgb = hexKeArgb(palet.aksenGelap);
  const borders = borderTipis(palet);
  row.height = 22;
  for (let c = 1; c <= jumlahKolom; c++) {
    const cell = row.getCell(c);
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: fillArgb } };
    cell.font = { name: "Calibri", size: 11, bold: true, color: { argb: textArgb } };
    cell.border = borders;
  }
}

export function aturLebarKolom(
  ws: Worksheet,
  lebarMinimal: Record<number, number> = {},
  maksLebar = 48
) {
  ws.columns.forEach((col, index) => {
    const colIdx = index + 1;
    let maxLen = lebarMinimal[colIdx] ?? 10;
    col.eachCell?.({ includeEmpty: false }, (cell) => {
      const val = cell.value;
      let textLen = 0;
      if (val instanceof Date) {
        textLen = cell.numFmt?.includes("hh:mm") ? 18 : 13;
      } else if (typeof val === "number") {
        if (cell.numFmt?.includes("Rp")) {
          textLen = Math.round(val).toLocaleString("id-ID").length + 5;
        } else {
          textLen = String(val).length + 3;
        }
      } else if (val !== null && val !== undefined) {
        textLen = String(val).length;
      }
      if (textLen > maxLen) maxLen = textLen;
    });
    col.width = Math.min(maksLebar, Math.max(lebarMinimal[colIdx] ?? 10, maxLen + 3));
  });
}

export function aturCetakA4(
  ws: Worksheet,
  orientasi: "portrait" | "landscape",
  barisJudul?: number,
  jumlahKolom?: number,
  bekukan = true,
  filterOtomatis = true
) {
  ws.pageSetup = {
    paperSize: 9,
    orientation: orientasi,
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
  };
  if (barisJudul) {
    ws.pageSetup.printTitlesRow = `${barisJudul}:${barisJudul}`;
    if (bekukan) {
      ws.views = [{ state: "frozen", ySplit: barisJudul }];
    }
    if (filterOtomatis && jumlahKolom) {
      ws.autoFilter = {
        from: { row: barisJudul, column: 1 },
        to: { row: barisJudul, column: jumlahKolom },
      };
    }
  }
}
