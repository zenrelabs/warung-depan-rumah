export type KelompokPengeluaran = "operasional" | "di_luar_modal";

export type KategoriPengeluaranItem = {
  value: string;
  label: string;
  kelompok: KelompokPengeluaran;
};

export const KATEGORI_PENGELUARAN: KategoriPengeluaranItem[] = [
  { value: "Gaji", label: "Gaji", kelompok: "operasional" },
  { value: "SDM", label: "SDM", kelompok: "operasional" },
  {
    value: "Utilitas",
    label: "Utilitas (listrik, air, internet)",
    kelompok: "operasional",
  },
  { value: "Sewa", label: "Sewa", kelompok: "operasional" },
  {
    value: "Perbaikan dan Peralatan",
    label: "Perbaikan dan Peralatan",
    kelompok: "operasional",
  },
  {
    value: "Bunga/Denda Utang",
    label: "Bunga/Denda Utang",
    kelompok: "operasional",
  },
  { value: "Marketing", label: "Marketing", kelompok: "operasional" },
  { value: "Operasional", label: "Operasional", kelompok: "operasional" },
  { value: "Lain-lain", label: "Lain-lain", kelompok: "operasional" },
  {
    value: "Bahan Baku/Restock",
    label: "Bahan Baku/Restock",
    kelompok: "di_luar_modal",
  },
  {
    value: "Cicilan Pokok Utang",
    label: "Cicilan Pokok Utang",
    kelompok: "di_luar_modal",
  },
];

export const LABEL_KELOMPOK: Record<KelompokPengeluaran, string> = {
  operasional: "Biaya operasional (mengurangi untung)",
  di_luar_modal: "Di luar modal (tidak mengurangi untung)",
};

const NILAI_DI_LUAR_MODAL = new Set(
  KATEGORI_PENGELUARAN.filter((k) => k.kelompok === "di_luar_modal").map(
    (k) => k.value
  )
);

export function kelompokKategori(
  kategori: string | null | undefined
): KelompokPengeluaran {
  const bersih = kategori?.trim() ?? "";
  return NILAI_DI_LUAR_MODAL.has(bersih) ? "di_luar_modal" : "operasional";
}

export function mengurangiUntung(
  kategori: string | null | undefined
): boolean {
  return kelompokKategori(kategori) === "operasional";
}
