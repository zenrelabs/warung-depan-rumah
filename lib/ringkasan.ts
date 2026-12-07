import {
  kelompokKategori,
  mengurangiUntung,
  type KelompokPengeluaran,
} from "@/lib/kategori";
import {
  bulanLabel,
  bulanLabelSingkat,
  formatJamMenitWita,
  geserBulanKey,
  hariIniWita,
  hariTerbaik,
  jamTersibuk,
  jumlahHariDalamBulan,
  omsetPerHari,
  pengeluaranPerKategori,
  perMetodeBayar,
  pesananPerJam,
  rataRataPerPesanan,
  toWita,
} from "@/lib/laporan";
import type { Expense, MenuItem, MenuModalMap, Order, OrderModalMap } from "@/lib/types";

export type BuatRingkasanInput = {
  orders: Order[];
  expenses: Expense[];
  menuModalMap: MenuModalMap;
  orderModalMap: OrderModalMap;
  bulanKey: string;
  bulanMulai?: string;
  menu?: MenuItem[];
};

export type RingkasanBulanan = {
  bulanKey: string;
  label: string;
  omset: number;
  hpp: number;
  labaKotor: number;
  marginKotor: number;
  biaya: number;
  labaBersih: number;
  marginBersih: number;
  jumlahTransaksi: number;
  rataPerPesanan: number;
  rataPesananPerHari: number;
  hariTerbaik: { tanggal: number; omset: number } | null;
  jamTersibuk: { jam: number; jumlah: number } | null;
  omsetHarian: { tanggal: number; jumlah: number; omset: number }[];
  perJam: number[];
  metodeBayar: { label: string; jumlahTransaksi: number; total: number; persen: number }[];
  pengeluaranKategori: { label: string; jumlah: number; total: number; persen: number }[];
  diLuarModal: number;
  diLuarModalKategori: { kategori: string; total: number; jumlah: number }[];
  pengeluaranRinci: {
    tanggal: string;
    kategori: string;
    keterangan: string | null;
    nominal: number;
    kelompok: KelompokPengeluaran;
  }[];
  menuTerjual: { nama: string; qty: number; omset: number }[];
  bulanLalu: {
    omset: number;
    labaBersih: number;
    jumlahTransaksi: number;
    persenOmset: number | null;
  } | null;
  tren: {
    bulanKey: string;
    label: string;
    omset: number;
    hpp: number;
    biaya: number;
    diLuarModal: number;
    labaBersih: number;
    jumlahTransaksi: number;
  }[];
  produkModalBelumDiisi: string[];
};

export function hitungHPPDenganMap(
  list: Order[],
  orderModalMap: OrderModalMap,
  menuModalMap: MenuModalMap
): number {
  return list.reduce(
    (sum, o) =>
      sum +
      o.items.reduce(
        (s, it) =>
          s +
          it.qty *
            (orderModalMap[o.id]?.[String(it.id)] ??
              it.modal ??
              menuModalMap[it.id] ??
              0),
        0
      ),
    0
  );
}

export function buatRingkasanBulanan(input: BuatRingkasanInput): RingkasanBulanan {
  const {
    orders,
    expenses,
    menuModalMap,
    orderModalMap,
    bulanKey,
    bulanMulai = "2026-09",
    menu,
  } = input;

  const paidOrders = orders.filter((o) => o.paid && o.status !== "Dibatalkan");
  const ordersBulan = paidOrders.filter((o) => toWita(o.created_at).bulanKey === bulanKey);
  const expensesBulan = expenses
    .filter((e) => toWita(e.tanggal).bulanKey === bulanKey)
    .slice()
    .sort((a, b) => toWita(a.tanggal).hariKey.localeCompare(toWita(b.tanggal).hariKey));
  const expensesOperasional = expensesBulan.filter((e) => mengurangiUntung(e.kategori));
  const expensesDiLuarModal = expensesBulan.filter((e) => !mengurangiUntung(e.kategori));

  const omset = ordersBulan.reduce((sum, o) => sum + o.total, 0);
  const hpp = hitungHPPDenganMap(ordersBulan, orderModalMap, menuModalMap);
  const labaKotor = omset - hpp;
  const marginKotor = omset > 0 ? (labaKotor / omset) * 100 : 0;
  const biaya = expensesOperasional.reduce((sum, e) => sum + e.nominal, 0);
  const labaBersih = labaKotor - biaya;
  const marginBersih = omset > 0 ? (labaBersih / omset) * 100 : 0;
  const jumlahTransaksi = ordersBulan.length;
  const rataPerPesanan = rataRataPerPesanan(omset, jumlahTransaksi);

  const hariIni = hariIniWita();
  const bulanIniKey = hariIni.slice(0, 7);
  const hariBerjalan =
    bulanKey === bulanIniKey
      ? Math.max(1, Number(hariIni.slice(8, 10)))
      : jumlahHariDalamBulan(bulanKey);
  const rataPesananPerHari = jumlahTransaksi / hariBerjalan;

  const omsetHarian = omsetPerHari(ordersBulan, bulanKey);
  const bestDay = hariTerbaik(omsetHarian);
  const perJam = pesananPerJam(ordersBulan);
  const busiestHour = jamTersibuk(perJam);

  const metodeCountMap: Record<string, number> = {};
  for (const o of ordersBulan) {
    const label = o.payment_method?.trim() || "Lainnya";
    metodeCountMap[label] = (metodeCountMap[label] || 0) + 1;
  }
  const metodeBayar = perMetodeBayar(ordersBulan).map((item) => ({
    label: item.label,
    jumlahTransaksi: metodeCountMap[item.label] || 0,
    total: item.value,
    persen: omset > 0 ? (item.value / omset) * 100 : 0,
  }));

  const kategoriCountMap: Record<string, number> = {};
  for (const e of expensesOperasional) {
    const label = e.kategori?.trim() || "Lain-lain";
    kategoriCountMap[label] = (kategoriCountMap[label] || 0) + 1;
  }
  const pengeluaranKategori = pengeluaranPerKategori(expensesOperasional).map((item) => ({
    label: item.label,
    jumlah: kategoriCountMap[item.label] || 0,
    total: item.value,
    persen: biaya > 0 ? (item.value / biaya) * 100 : 0,
  }));

  const diLuarModal = expensesDiLuarModal.reduce((sum, e) => sum + e.nominal, 0);
  const diLuarModalMap: Record<string, { total: number; jumlah: number }> = {};
  for (const e of expensesDiLuarModal) {
    const kategori = e.kategori.trim();
    if (!diLuarModalMap[kategori]) {
      diLuarModalMap[kategori] = { total: 0, jumlah: 0 };
    }
    diLuarModalMap[kategori].total += e.nominal;
    diLuarModalMap[kategori].jumlah += 1;
  }
  const diLuarModalKategori = Object.entries(diLuarModalMap)
    .map(([kategori, val]) => ({
      kategori,
      total: val.total,
      jumlah: val.jumlah,
    }))
    .sort((a, b) => b.total - a.total);

  const pengeluaranRinci = expensesBulan.map((e) => ({
    tanggal: e.tanggal,
    kategori: e.kategori,
    keterangan: e.keterangan,
    nominal: e.nominal,
    kelompok: kelompokKategori(e.kategori),
  }));

  const menuMap: Record<string, { qty: number; omset: number }> = {};
  for (const o of ordersBulan) {
    for (const it of o.items) {
      if (!menuMap[it.name]) {
        menuMap[it.name] = { qty: 0, omset: 0 };
      }
      menuMap[it.name].qty += it.qty;
      menuMap[it.name].omset += it.qty * it.price;
    }
  }
  const menuTerjual = Object.entries(menuMap)
    .map(([nama, val]) => ({ nama, qty: val.qty, omset: val.omset }))
    .sort((a, b) => b.qty - a.qty || b.omset - a.omset);

  const prevKey = geserBulanKey(bulanKey, -1);
  let bulanLalu: RingkasanBulanan["bulanLalu"] = null;
  if (prevKey >= bulanMulai) {
    const prevOrders = paidOrders.filter((o) => toWita(o.created_at).bulanKey === prevKey);
    const prevOmset = prevOrders.reduce((s, o) => s + o.total, 0);
    const prevHpp = hitungHPPDenganMap(prevOrders, orderModalMap, menuModalMap);
    const prevBiaya = expenses
      .filter((e) => toWita(e.tanggal).bulanKey === prevKey && mengurangiUntung(e.kategori))
      .reduce((s, e) => s + e.nominal, 0);
    const prevLabaBersih = prevOmset - prevHpp - prevBiaya;
    const persenOmset =
      prevOmset > 0 ? Math.round(((omset - prevOmset) / prevOmset) * 100) : null;
    bulanLalu = {
      omset: prevOmset,
      labaBersih: prevLabaBersih,
      jumlahTransaksi: prevOrders.length,
      persenOmset,
    };
  }

  const trenKeys: string[] = [];
  for (let i = 5; i >= 0; i--) {
    const k = geserBulanKey(bulanKey, -i);
    if (k >= bulanMulai) trenKeys.push(k);
  }
  const tren = trenKeys.map((mk) => {
    const mOrders = paidOrders.filter((o) => toWita(o.created_at).bulanKey === mk);
    const mOmset = mOrders.reduce((s, o) => s + o.total, 0);
    const mHpp = hitungHPPDenganMap(mOrders, orderModalMap, menuModalMap);
    const mBiaya = expenses
      .filter((e) => toWita(e.tanggal).bulanKey === mk && mengurangiUntung(e.kategori))
      .reduce((s, e) => s + e.nominal, 0);
    const mDiLuarModal = expenses
      .filter((e) => toWita(e.tanggal).bulanKey === mk && !mengurangiUntung(e.kategori))
      .reduce((s, e) => s + e.nominal, 0);
    return {
      bulanKey: mk,
      label: bulanLabelSingkat(mk),
      omset: mOmset,
      hpp: mHpp,
      biaya: mBiaya,
      diLuarModal: mDiLuarModal,
      labaBersih: mOmset - mHpp - mBiaya,
      jumlahTransaksi: mOrders.length,
    };
  });

  const missingIds = menu
    ? new Set(menu.filter((m) => menuModalMap[m.id] === undefined).map((m) => m.id))
    : null;
  const missingNames = new Set<string>();
  for (const o of ordersBulan) {
    for (const it of o.items) {
      const orderModal = orderModalMap[o.id]?.[String(it.id)];
      const hasSnapshot =
        (orderModal !== null && orderModal !== undefined) ||
        (it.modal !== null && it.modal !== undefined);
      const isMissing = missingIds
        ? missingIds.has(it.id)
        : menuModalMap[it.id] === undefined;
      if (!hasSnapshot && isMissing) {
        missingNames.add(it.name);
      }
    }
  }

  return {
    bulanKey,
    label: bulanLabel(bulanKey),
    omset,
    hpp,
    labaKotor,
    marginKotor,
    biaya,
    labaBersih,
    marginBersih,
    jumlahTransaksi,
    rataPerPesanan,
    rataPesananPerHari,
    hariTerbaik: bestDay ? { tanggal: bestDay.tanggal, omset: bestDay.omset } : null,
    jamTersibuk: busiestHour,
    omsetHarian,
    perJam,
    metodeBayar,
    pengeluaranKategori,
    diLuarModal,
    diLuarModalKategori,
    pengeluaranRinci,
    menuTerjual,
    bulanLalu,
    tren,
    produkModalBelumDiisi: Array.from(missingNames),
  };
}

export type StatusKeuangan = "UNTUNG" | "RUGI" | "IMPAS";

export type RekapBulananItem = {
  bulanKey: string;
  label: string;
  jumlahTransaksi: number;
  omset: number;
  hpp: number;
  labaKotor: number;
  biaya: number;
  diLuarModal: number;
  labaBersih: number;
  marginBersih: number;
  persenOmsetDariBulanLalu: number | null;
  status: StatusKeuangan;
};

export type BuatRekapInput = {
  orders: Order[];
  expenses: Expense[];
  menuModalMap: MenuModalMap;
  orderModalMap: OrderModalMap;
  bulanSampai: string;
  bulanMulai?: string;
};

export function buatRekapBulanan(input: BuatRekapInput): RekapBulananItem[] {
  const {
    orders,
    expenses,
    menuModalMap,
    orderModalMap,
    bulanSampai,
    bulanMulai = "2026-09",
  } = input;

  const hasil: RekapBulananItem[] = [];
  let cur = bulanMulai;
  let langkah = 0;

  while (cur <= bulanSampai && langkah < 240) {
    const r = buatRingkasanBulanan({
      orders,
      expenses,
      menuModalMap,
      orderModalMap,
      bulanKey: cur,
      bulanMulai,
    });

    const status: StatusKeuangan =
      r.labaBersih > 0 ? "UNTUNG" : r.labaBersih < 0 ? "RUGI" : "IMPAS";

    hasil.push({
      bulanKey: r.bulanKey,
      label: r.label,
      jumlahTransaksi: r.jumlahTransaksi,
      omset: r.omset,
      hpp: r.hpp,
      labaKotor: r.labaKotor,
      biaya: r.biaya,
      diLuarModal: r.diLuarModal,
      labaBersih: r.labaBersih,
      marginBersih: r.marginBersih,
      persenOmsetDariBulanLalu: r.bulanLalu ? r.bulanLalu.persenOmset : null,
      status,
    });

    cur = geserBulanKey(cur, 1);
    langkah += 1;
  }

  return hasil;
}

export type RingkasanHarian = {
  hariKey: string;
  labelHari: string;
  omset: number;
  jumlahTransaksi: number;
  rataPerPesanan: number;
  hpp: number;
  labaKotor: number;
  marginKotor: number;
  pengeluaranTotal: number;
  pengeluaranRinci: {
    kategori: string;
    keterangan: string | null;
    nominal: number;
  }[];
  metodeBayar: { label: string; jumlahTransaksi: number; total: number; persen: number }[];
  menuTerjual: { nama: string; qty: number; omset: number }[];
  perJam: number[];
  transaksi: {
    id: number;
    kodePesanan: string;
    nomorBulan: number | null;
    jam: string;
    metode: string;
    total: number;
  }[];
  jumlahDibatalkan: number;
  jumlahBelumSelesai: number;
  hariSebelumnya: {
    hariKey: string;
    omset: number;
    jumlahTransaksi: number;
    persenOmset: number | null;
  };
};

export function geserHariKey(hariKey: string, n: number): string {
  const [y, m, d] = hariKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  const tahun = dt.getUTCFullYear();
  const bulan = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const tgl = String(dt.getUTCDate()).padStart(2, "0");
  return `${tahun}-${bulan}-${tgl}`;
}

export function buatRingkasanHarian(input: {
  orders: Order[];
  expenses: Expense[];
  menuModalMap: MenuModalMap;
  orderModalMap: OrderModalMap;
  hariKey: string;
}): RingkasanHarian {
  const { orders, expenses, menuModalMap, orderModalMap, hariKey } = input;

  const [tahun, bulan, tanggal] = hariKey.split("-").map(Number);
  const labelHari = new Date(
    Date.UTC(tahun || 1970, (bulan || 1) - 1, tanggal || 1)
  ).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  const ordersPadaTanggal = orders.filter(
    (o) => toWita(o.created_at).hariKey === hariKey
  );
  const jumlahDibatalkan = ordersPadaTanggal.filter(
    (o) => o.status === "Dibatalkan"
  ).length;
  const jumlahBelumSelesai = ordersPadaTanggal.filter(
    (o) => o.status === "Diproses"
  ).length;

  const paidOrders = orders.filter((o) => o.paid && o.status !== "Dibatalkan");
  const ordersHari = paidOrders.filter(
    (o) => toWita(o.created_at).hariKey === hariKey
  );
  const expensesHari = expenses.filter(
    (e) => toWita(e.tanggal).hariKey === hariKey
  );

  const omset = ordersHari.reduce((sum, o) => sum + o.total, 0);
  const jumlahTransaksi = ordersHari.length;
  const rataPerPesanan = rataRataPerPesanan(omset, jumlahTransaksi);
  const hpp = hitungHPPDenganMap(ordersHari, orderModalMap, menuModalMap);
  const labaKotor = omset - hpp;
  const marginKotor = omset > 0 ? (labaKotor / omset) * 100 : 0;

  const pengeluaranTotal = expensesHari.reduce((sum, e) => sum + e.nominal, 0);
  const pengeluaranRinci = expensesHari.map((e) => ({
    kategori: e.kategori,
    keterangan: e.keterangan,
    nominal: e.nominal,
  }));

  const metodeCountMap: Record<string, number> = {};
  for (const o of ordersHari) {
    const label = o.payment_method?.trim() || "Lainnya";
    metodeCountMap[label] = (metodeCountMap[label] || 0) + 1;
  }
  const metodeBayar = perMetodeBayar(ordersHari).map((item) => ({
    label: item.label,
    jumlahTransaksi: metodeCountMap[item.label] || 0,
    total: item.value,
    persen: omset > 0 ? (item.value / omset) * 100 : 0,
  }));

  const menuMap: Record<string, { qty: number; omset: number }> = {};
  for (const o of ordersHari) {
    for (const it of o.items) {
      if (!menuMap[it.name]) {
        menuMap[it.name] = { qty: 0, omset: 0 };
      }
      menuMap[it.name].qty += it.qty;
      menuMap[it.name].omset += it.qty * it.price;
    }
  }
  const menuTerjual = Object.entries(menuMap)
    .map(([nama, val]) => ({ nama, qty: val.qty, omset: val.omset }))
    .sort((a, b) => b.qty - a.qty || b.omset - a.omset);

  const perJam = pesananPerJam(ordersHari);

  const transaksi = ordersHari
    .slice()
    .sort((a, b) => {
      const ta = new Date(a.created_at).getTime();
      const tb = new Date(b.created_at).getTime();
      const diff =
        (Number.isFinite(tb) ? tb : 0) - (Number.isFinite(ta) ? ta : 0);
      return diff !== 0 ? diff : b.id - a.id;
    })
    .map((o) => ({
      id: o.id,
      kodePesanan: o.kode_pesanan,
      nomorBulan: o.nomor_bulan ?? null,
      jam: formatJamMenitWita(o.created_at),
      metode: o.payment_method?.trim() || "Lainnya",
      total: o.total,
    }));

  const prevHariKey = geserHariKey(hariKey, -1);
  const prevOrders = paidOrders.filter(
    (o) => toWita(o.created_at).hariKey === prevHariKey
  );
  const prevOmset = prevOrders.reduce((sum, o) => sum + o.total, 0);
  const persenOmset =
    prevOmset > 0 ? Math.round(((omset - prevOmset) / prevOmset) * 100) : null;

  return {
    hariKey,
    labelHari,
    omset,
    jumlahTransaksi,
    rataPerPesanan,
    hpp,
    labaKotor,
    marginKotor,
    pengeluaranTotal,
    pengeluaranRinci,
    metodeBayar,
    menuTerjual,
    perJam,
    transaksi,
    jumlahDibatalkan,
    jumlahBelumSelesai,
    hariSebelumnya: {
      hariKey: prevHariKey,
      omset: prevOmset,
      jumlahTransaksi: prevOrders.length,
      persenOmset,
    },
  };
}

export function hitungCakupanHPP(
  orders: Order[],
  orderModalMap: OrderModalMap,
  menuModalMap: MenuModalMap
): number {
  const paidOrders = orders.filter((o) => o.paid && o.status !== "Dibatalkan");
  let totalPenjualan = 0;
  let penjualanBermodal = 0;

  for (const o of paidOrders) {
    for (const it of o.items) {
      const nilai = it.price * it.qty;
      totalPenjualan += nilai;
      const orderModal = orderModalMap[o.id]?.[String(it.id)];
      const itemModal = it.modal;
      const menuModal = menuModalMap[it.id];
      const modalTerpakai =
        orderModal !== null && orderModal !== undefined
          ? orderModal
          : itemModal !== null && itemModal !== undefined
            ? itemModal
            : menuModal !== null && menuModal !== undefined
              ? menuModal
              : null;
      if (typeof modalTerpakai === "number" && Number.isFinite(modalTerpakai)) {
        penjualanBermodal += nilai;
      }
    }
  }

  return totalPenjualan > 0 ? (penjualanBermodal / totalPenjualan) * 100 : 0;
}

export type OmsetHariMingguItem = {
  hari: string;
  label: string;
  totalOmset: number;
  jumlahKemunculan: number;
  rataOmset: number;
  jumlahTransaksi: number;
};

const HARI_MINGGU_URUT: { hari: string; label: string }[] = [
  { hari: "Senin", label: "Sen" },
  { hari: "Selasa", label: "Sel" },
  { hari: "Rabu", label: "Rab" },
  { hari: "Kamis", label: "Kam" },
  { hari: "Jumat", label: "Jum" },
  { hari: "Sabtu", label: "Sab" },
  { hari: "Minggu", label: "Min" },
];

export function omsetPerHariDalamMinggu(
  orders: Order[],
  bulanKey: string,
  sampaiHariKey: string
): OmsetHariMingguItem[] {
  const totalHari = jumlahHariDalamBulan(bulanKey);
  const sampaiBulan = sampaiHariKey.slice(0, 7);

  let maksTanggal = 0;
  if (bulanKey < sampaiBulan) {
    maksTanggal = totalHari;
  } else if (bulanKey === sampaiBulan) {
    const tglSampai = Number(sampaiHariKey.slice(8, 10));
    maksTanggal = Number.isFinite(tglSampai)
      ? Math.max(0, Math.min(totalHari, tglSampai))
      : 0;
  }

  const jumlahKemunculan = Array<number>(7).fill(0);
  const totalOmset = Array<number>(7).fill(0);
  const jumlahTransaksi = Array<number>(7).fill(0);

  const [tahun, bulan] = bulanKey.split("-").map(Number);
  for (let tgl = 1; tgl <= maksTanggal; tgl++) {
    const utcDay = new Date(Date.UTC(tahun, bulan - 1, tgl)).getUTCDay();
    const idx = (utcDay + 6) % 7;
    jumlahKemunculan[idx] += 1;
  }

  const paidOrders = orders.filter((o) => o.paid && o.status !== "Dibatalkan");
  for (const o of paidOrders) {
    const w = toWita(o.created_at);
    if (w.bulanKey !== bulanKey || w.tanggal > maksTanggal) continue;
    const utcDay = new Date(Date.UTC(w.tahun, w.bulan - 1, w.tanggal)).getUTCDay();
    const idx = (utcDay + 6) % 7;
    totalOmset[idx] += o.total;
    jumlahTransaksi[idx] += 1;
  }

  return HARI_MINGGU_URUT.map((meta, idx) => ({
    hari: meta.hari,
    label: meta.label,
    totalOmset: totalOmset[idx],
    jumlahKemunculan: jumlahKemunculan[idx],
    rataOmset: jumlahKemunculan[idx] > 0 ? totalOmset[idx] / jumlahKemunculan[idx] : 0,
    jumlahTransaksi: jumlahTransaksi[idx],
  }));
}
