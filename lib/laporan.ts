import type { Expense, Order } from "@/lib/types";

export const WITA_OFFSET_MS = 8 * 60 * 60 * 1000;

const BULAN_NAMA = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

export type WitaParts = {
  tahun: number;
  bulan: number;
  tanggal: number;
  jam: number;
  menit: number;
  hariKey: string;
  bulanKey: string;
};

export type OmsetHarianItem = {
  tanggal: number;
  omset: number;
  jumlah: number;
};

export type LabelValueItem = {
  label: string;
  value: number;
};

export function toWita(iso: string): WitaParts {
  const ms = new Date(iso).getTime();
  const d = new Date((Number.isNaN(ms) ? 0 : ms) + WITA_OFFSET_MS);
  const tahun = d.getUTCFullYear();
  const bulan = d.getUTCMonth() + 1;
  const tanggal = d.getUTCDate();
  const jam = d.getUTCHours();
  const menit = d.getUTCMinutes();
  const bulanStr = String(bulan).padStart(2, "0");
  const tglStr = String(tanggal).padStart(2, "0");
  return {
    tahun,
    bulan,
    tanggal,
    jam,
    menit,
    hariKey: `${tahun}-${bulanStr}-${tglStr}`,
    bulanKey: `${tahun}-${bulanStr}`,
  };
}

export function bulanKeyDariDate(d: Date): string {
  const shifted = new Date(d.getTime() + WITA_OFFSET_MS);
  const tahun = shifted.getUTCFullYear();
  const bulan = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  return `${tahun}-${bulan}`;
}

export function hariIniWita(): string {
  return toWita(new Date().toISOString()).hariKey;
}

export function geserHariWita(hariKey: string, deltaHari: number): string {
  const [y, m, d] = hariKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaHari));
  const tahun = dt.getUTCFullYear();
  const bulan = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const tgl = String(dt.getUTCDate()).padStart(2, "0");
  return `${tahun}-${bulan}-${tgl}`;
}

export function jumlahHariDalamBulan(bulanKey: string): number {
  const [y, m] = bulanKey.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function bulanLabel(bulanKey: string): string {
  const [y, m] = bulanKey.split("-").map(Number);
  const nama = BULAN_NAMA[(m || 1) - 1] || "";
  return `${nama} ${y}`;
}

export function bulanLabelSingkat(bulanKey: string): string {
  const [y, m] = bulanKey.split("-").map(Number);
  const nama = (BULAN_NAMA[(m || 1) - 1] || "").slice(0, 3);
  return `${nama} ${String(y).slice(-2)}`;
}

export function geserBulanKey(bulanKey: string, deltaBulan: number): string {
  const [y, m] = bulanKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + deltaBulan, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function formatJamMenitWita(iso: string): string {
  const w = toWita(iso);
  return `${String(w.jam).padStart(2, "0")}:${String(w.menit).padStart(2, "0")}`;
}

export function omsetPerHari(orders: Order[], bulanKey: string): OmsetHarianItem[] {
  const totalHari = jumlahHariDalamBulan(bulanKey);
  const hasil: OmsetHarianItem[] = Array.from({ length: totalHari }, (_, idx) => ({
    tanggal: idx + 1,
    omset: 0,
    jumlah: 0,
  }));
  for (const o of orders) {
    const w = toWita(o.created_at);
    if (w.bulanKey !== bulanKey) continue;
    const item = hasil[w.tanggal - 1];
    if (item) {
      item.omset += o.total;
      item.jumlah += 1;
    }
  }
  return hasil;
}

export function pesananPerJam(orders: Order[]): number[] {
  const counts = Array<number>(24).fill(0);
  for (const o of orders) {
    const { jam } = toWita(o.created_at);
    if (jam >= 0 && jam < 24) {
      counts[jam] += 1;
    }
  }
  return counts;
}

export function perMetodeBayar(orders: Order[]): LabelValueItem[] {
  const map: Record<string, number> = {};
  for (const o of orders) {
    const label = o.payment_method?.trim() || "Lainnya";
    map[label] = (map[label] || 0) + o.total;
  }
  return Object.entries(map)
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);
}

export function pengeluaranPerKategori(expenses: Expense[]): LabelValueItem[] {
  const map: Record<string, number> = {};
  for (const e of expenses) {
    const label = e.kategori?.trim() || "Lain-lain";
    map[label] = (map[label] || 0) + e.nominal;
  }
  return Object.entries(map)
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);
}

export function topMenu(orders: Order[], n: number): [string, number][] {
  const counter: Record<string, number> = {};
  for (const o of orders) {
    for (const it of o.items) {
      counter[it.name] = (counter[it.name] || 0) + it.qty;
    }
  }
  return Object.entries(counter)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n);
}

export function rataRataPerPesanan(omset: number, jumlah: number): number {
  return jumlah > 0 ? omset / jumlah : 0;
}

export function hariTerbaik(items: OmsetHarianItem[]): OmsetHarianItem | null {
  let best: OmsetHarianItem | null = null;
  for (const item of items) {
    if (item.omset > 0 && (!best || item.omset > best.omset)) {
      best = item;
    }
  }
  return best;
}

export function jamTersibuk(counts: number[]): { jam: number; jumlah: number } | null {
  let bestJam = -1;
  let bestCount = 0;
  for (let jam = 0; jam < counts.length; jam++) {
    if (counts[jam] > bestCount) {
      bestCount = counts[jam];
      bestJam = jam;
    }
  }
  if (bestJam === -1) return null;
  return { jam: bestJam, jumlah: bestCount };
}

export function warnaMetodeBayar(label: string): string {
  const lower = label.trim().toLowerCase();
  if (lower === "cash") return "var(--forest)";
  if (lower === "qris") return "var(--rust)";
  if (lower.includes("transfer")) return "var(--blue)";
  return "var(--amber)";
}

export function warnaKategoriPengeluaran(label: string): string {
  switch (label.trim()) {
    case "Bahan Baku/Restock":
    case "Sewa":
      return "var(--forest)";
    case "Utilitas":
      return "var(--blue)";
    case "Operasional":
    case "Perbaikan dan Peralatan":
      return "var(--amber)";
    case "Marketing":
    case "Bunga/Denda Utang":
      return "var(--rust)";
    case "SDM":
      return "var(--purple)";
    case "Gaji":
      return "var(--green-ok)";
    case "Cicilan Pokok Utang":
    case "Lain-lain":
    default:
      return "var(--walnut-soft)";
  }
}

export function buatTickSumbu(maks: number, bilanganBulat: boolean): number[] {
  if (!Number.isFinite(maks) || maks <= 0) {
    return [0];
  }

  const maxIntervals = 4;
  const minStep = maks / maxIntervals;
  const exp = Math.floor(Math.log10(minStep));
  const multipliers = [1, 2, 2.5, 5];

  let chosenStep = 0;
  for (let e = exp - 1; e <= exp + 2; e++) {
    const pow10 = Math.pow(10, e);
    for (const m of multipliers) {
      const candidate = Number((m * pow10).toPrecision(12));
      if (candidate <= 0) continue;
      if (bilanganBulat && (candidate < 1 || !Number.isInteger(candidate))) {
        continue;
      }
      const steps = Math.ceil(maks / candidate);
      const top = Number((steps * candidate).toPrecision(12));
      if (steps <= maxIntervals && top >= maks) {
        chosenStep = candidate;
        break;
      }
    }
    if (chosenStep > 0) break;
  }

  if (chosenStep <= 0) {
    chosenStep = bilanganBulat ? Math.ceil(minStep) : minStep;
  }

  const count = Math.max(1, Math.min(maxIntervals, Math.ceil(maks / chosenStep)));
  const ticks: number[] = [0];
  for (let i = 1; i <= count; i++) {
    const val = Number((i * chosenStep).toPrecision(12));
    if (val > ticks[ticks.length - 1]) {
      ticks.push(val);
    }
  }
  if (ticks[ticks.length - 1] < maks) {
    const extra = Number(((count + 1) * chosenStep).toPrecision(12));
    if (extra > ticks[ticks.length - 1]) {
      ticks.push(extra);
    }
  }

  return ticks;
}

export function formatTanggalWita(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Makassar",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatTanggalJamWita(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  const tgl = formatTanggalWita(iso);
  const jam = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Makassar",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    hourCycle: "h23",
  })
    .format(d)
    .replace(".", ":");
  return `${tgl}, ${jam}`;
}

export type RingkasanJamRamai = {
  total: number;
  jamAwal: number | null;
  jamAkhir: number | null;
  puncak: number[];
  jumlahPuncak: number;
};

export function ringkasJamRamai(counts: number[]): RingkasanJamRamai {
  let total = 0;
  let jamAwal: number | null = null;
  let jamAkhir: number | null = null;
  let jumlahPuncak = 0;

  for (let jam = 0; jam < counts.length; jam++) {
    const val = counts[jam] ?? 0;
    const jumlah = Number.isFinite(val) && val > 0 ? val : 0;
    total += jumlah;
    if (jumlah > 0) {
      if (jamAwal === null) jamAwal = jam;
      jamAkhir = jam;
      if (jumlah > jumlahPuncak) {
        jumlahPuncak = jumlah;
      }
    }
  }

  if (total === 0) {
    return {
      total: 0,
      jamAwal: null,
      jamAkhir: null,
      puncak: [],
      jumlahPuncak: 0,
    };
  }

  const puncak: number[] = [];
  for (let jam = 0; jam < counts.length; jam++) {
    const val = counts[jam] ?? 0;
    if (Number.isFinite(val) && val === jumlahPuncak) {
      puncak.push(jam);
    }
  }

  return {
    total,
    jamAwal,
    jamAkhir,
    puncak,
    jumlahPuncak,
  };
}
