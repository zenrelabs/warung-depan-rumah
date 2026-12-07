'use client';

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  getMyProfile,
  getOrders,
  getExpenses,
  addExpense,
  updateExpense,
  deleteExpense,
  getDaftarStaf,
  getMenu,
  getMenuModalMap,
  getOrderModalMap,
} from "@/lib/queries";
import {
  bulanKeyDariDate,
  bulanLabel,
  bulanLabelSingkat,
  formatJamMenitWita,
  geserBulanKey,
  geserHariWita,
  hariIniWita,
  hariTerbaik,
  jamTersibuk,
  jumlahHariDalamBulan,
  omsetPerHari,
  pengeluaranPerKategori,
  perMetodeBayar,
  pesananPerJam,
  rataRataPerPesanan,
  ringkasJamRamai,
  topMenu,
  toWita,
  warnaKategoriPengeluaran,
  warnaMetodeBayar,
} from "@/lib/laporan";
import RingkasanPembayaran from "@/components/RingkasanPembayaran";
import SectionCard from "@/components/laporan/SectionCard";
import KpiCard from "@/components/laporan/KpiCard";
import FitText from "@/components/laporan/FitText";
import BarChart from "@/components/laporan/BarChart";
import DonutChart from "@/components/laporan/DonutChart";
import HBarList from "@/components/laporan/HBarList";
import LaporanPerTanggal from "@/components/laporan/LaporanPerTanggal";
import RingkasanSingkat from "@/components/laporan/RingkasanSingkat";
import LipatanRincian from "@/components/laporan/LipatanRincian";
import DaftarPengeluaran from "@/components/laporan/DaftarPengeluaran";
import DiLuarModal from "@/components/laporan/DiLuarModal";
import JamRamai from "@/components/laporan/JamRamai";
import {
  buatRingkasanBulanan,
  hitungCakupanHPP,
  omsetPerHariDalamMinggu,
} from "@/lib/ringkasan";
import {
  KATEGORI_PENGELUARAN,
  LABEL_KELOMPOK,
  mengurangiUntung,
} from "@/lib/kategori";
import type { AdminProfile, Order, Expense, MenuItem, MenuModalMap, OrderModalMap } from "@/lib/types";

const LAPORAN_BULANAN_MULAI = "2026-09";
const HARI_SINGKAT = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const KATEGORI_OPERASIONAL = KATEGORI_PENGELUARAN.filter(
  (k) => k.kelompok === "operasional"
);
const KATEGORI_DI_LUAR_MODAL = KATEGORI_PENGELUARAN.filter(
  (k) => k.kelompok === "di_luar_modal"
);

function formatRupiah(n: number) {
  const bulat = Math.round(Number.isFinite(n) ? n : 0);
  const abs = Math.abs(bulat).toLocaleString("id-ID");
  return bulat < 0 ? `-Rp ${abs}` : `Rp ${abs}`;
}

function formatPercent(n: number) {
  if (!Number.isFinite(n)) return "0%";
  return n.toFixed(1) + "%";
}

function hariSingkatWita(hariKey: string): string {
  const [y, m, d] = hariKey.split("-").map(Number);
  const idx = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return HARI_SINGKAT[idx] ?? "";
}

export default function LaporanPage() {
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [menuModalMap, setMenuModalMap] = useState<MenuModalMap>({});
  const [orderModalMap, setOrderModalMap] = useState<OrderModalMap>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [lastUpdatedWita, setLastUpdatedWita] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [expKategori, setExpKategori] = useState("");
  const [expNominal, setExpNominal] = useState("");
  const [expKeterangan, setExpKeterangan] = useState("");
  const [savingExpense, setSavingExpense] = useState(false);
  const [namaPengguna, setNamaPengguna] = useState<Record<string, string>>({});
  const namaPenggunaLoadedRef = useRef(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [editExpKategori, setEditExpKategori] = useState("");
  const [editExpNominal, setEditExpNominal] = useState("");
  const [editExpKeterangan, setEditExpKeterangan] = useState("");
  const [editExpTanggal, setEditExpTanggal] = useState("");
  const [editExpTanggalAwal, setEditExpTanggalAwal] = useState("");
  const [savingEditExpense, setSavingEditExpense] = useState(false);
  const [editExpenseError, setEditExpenseError] = useState<string | null>(null);
  const [deletingExpense, setDeletingExpense] = useState<Expense | null>(null);
  const [deletingExpenseBusy, setDeletingExpenseBusy] = useState(false);
  const [deleteExpenseError, setDeleteExpenseError] = useState<string | null>(null);
  const editDialogRef = useRef<HTMLDialogElement | null>(null);
  const deleteDialogRef = useRef<HTMLDialogElement | null>(null);
  const [activeTab, setActiveTab] = useState<"harian" | "bulanan">("harian");

  const todayWita = useMemo(() => hariIniWita(), []);
  const yesterdayWita = useMemo(() => geserHariWita(todayWita, -1), [todayWita]);
  const currentMonthKey = useMemo(() => bulanKeyDariDate(new Date()), []);
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonthKey);
  const [selectedHari, setSelectedHari] = useState<string>(() =>
    todayWita >= "2026-09-01" ? todayWita : "2026-09-01"
  );
  const laporanTanggalRef = useRef<HTMLDivElement | null>(null);

  const isSuper = profile?.role === "super";

  async function loadAll() {
    try {
      const prof = await getMyProfile();
      setProfile(prof);

      const allOrders = await getOrders();
      setOrders(allOrders);

      const menuList = await getMenu();
      setMenu(menuList);

      if (prof?.role === "super") {
        const [expList, mModalMap, oModalMap] = await Promise.all([
          getExpenses(),
          getMenuModalMap(),
          getOrderModalMap(),
        ]);
        setExpenses(expList);
        setMenuModalMap(mModalMap);
        setOrderModalMap(oModalMap);
        if (!namaPenggunaLoadedRef.current) {
          const fallbackMap: Record<string, string> = {};
          if (prof.id && prof.nama) fallbackMap[prof.id] = prof.nama;
          try {
            const stafList = await getDaftarStaf();
            for (const staf of stafList) {
              if (staf.id && staf.nama) fallbackMap[staf.id] = staf.nama;
            }
            namaPenggunaLoadedRef.current = true;
          } catch (err) {
            console.error(err);
          }
          setNamaPengguna(fallbackMap);
        }
      }
      setLoadError(false);
      setLastUpdatedWita(formatJamMenitWita(new Date().toISOString()));
    } catch (err) {
      console.error(err);
      setLoadError(true);
    }
  }

  useEffect(() => {
    async function init() {
      setLoading(true);
      await loadAll();
      setLoading(false);
    }
    init();
  }, []);

  useEffect(() => {
    const dialog = editDialogRef.current;
    if (!dialog) return;
    if (editingExpense && !dialog.open) {
      dialog.showModal();
    } else if (!editingExpense && dialog.open) {
      dialog.close();
    }
  }, [editingExpense]);

  useEffect(() => {
    const dialog = deleteDialogRef.current;
    if (!dialog) return;
    if (deletingExpense && !dialog.open) {
      dialog.showModal();
    } else if (!deletingExpense && dialog.open) {
      dialog.close();
    }
  }, [deletingExpense]);

  async function handleRefresh() {
    setRefreshing(true);
    await loadAll();
    setRefreshing(false);
  }

  const missingModalIds = useMemo(
    () => new Set(menu.filter((m) => menuModalMap[m.id] === undefined).map((m) => m.id)),
    [menu, menuModalMap]
  );

  function hitungHPP(list: Order[]) {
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

  function produkModalBelumDiisi(list: Order[]) {
    const names = new Set<string>();
    list.forEach((o) =>
      o.items.forEach((it) => {
        const orderModal = orderModalMap[o.id]?.[String(it.id)];
        const hasSnapshot =
          (orderModal !== null && orderModal !== undefined) ||
          (it.modal !== null && it.modal !== undefined);
        if (!hasSnapshot && missingModalIds.has(it.id)) names.add(it.name);
      })
    );
    return Array.from(names);
  }

  const paidOrders = useMemo(
    () => orders.filter((o) => o.paid && o.status !== "Dibatalkan"),
    [orders]
  );
  const totalOmset = useMemo(
    () => paidOrders.reduce((sum, o) => sum + o.total, 0),
    [paidOrders]
  );
  const jumlahTransaksi = paidOrders.length;

  // Data Tab Harian
  const ordersHariIniPaid = useMemo(
    () => paidOrders.filter((o) => toWita(o.created_at).hariKey === todayWita),
    [paidOrders, todayWita]
  );
  const omsetHariIni = useMemo(
    () => ordersHariIniPaid.reduce((sum, o) => sum + o.total, 0),
    [ordersHariIniPaid]
  );
  const ordersKemarinPaid = useMemo(
    () => paidOrders.filter((o) => toWita(o.created_at).hariKey === yesterdayWita),
    [paidOrders, yesterdayWita]
  );
  const omsetKemarin = useMemo(
    () => ordersKemarinPaid.reduce((sum, o) => sum + o.total, 0),
    [ordersKemarinPaid]
  );
  const omsetHariIniDelta =
    omsetKemarin > 0 ? Math.round(((omsetHariIni - omsetKemarin) / omsetKemarin) * 100) : null;

  const last7DayKeys = useMemo(
    () => [6, 5, 4, 3, 2, 1, 0].map((n) => geserHariWita(todayWita, -n)),
    [todayWita]
  );
  const dayRevenue = useMemo(
    () =>
      last7DayKeys.map((dk) =>
        paidOrders
          .filter((o) => toWita(o.created_at).hariKey === dk)
          .reduce((sum, o) => sum + o.total, 0)
      ),
    [paidOrders, last7DayKeys]
  );
  const totalOmset7Hari = dayRevenue.reduce((a, b) => a + b, 0);

  const menuTerlaris = useMemo(() => topMenu(paidOrders, 5), [paidOrders]);

  const paidOrdersThisMonth = useMemo(
    () => paidOrders.filter((o) => toWita(o.created_at).bulanKey === currentMonthKey),
    [paidOrders, currentMonthKey]
  );
  const omsetBulanIni = useMemo(
    () => paidOrdersThisMonth.reduce((sum, o) => sum + o.total, 0),
    [paidOrdersThisMonth]
  );
  const hppBulanIni = useMemo(
    () => hitungHPP(paidOrdersThisMonth),
    [paidOrdersThisMonth, orderModalMap, menuModalMap]
  );
  const labaKotorBulanIni = omsetBulanIni - hppBulanIni;
  const marginKotorBulanIni = omsetBulanIni > 0 ? (labaKotorBulanIni / omsetBulanIni) * 100 : 0;
  const expensesThisMonth = useMemo(
    () => expenses.filter((e) => toWita(e.tanggal).bulanKey === currentMonthKey),
    [expenses, currentMonthKey]
  );
  const expensesOperasionalBulanIni = useMemo(
    () => expensesThisMonth.filter((e) => mengurangiUntung(e.kategori)),
    [expensesThisMonth]
  );
  const totalExpensesBulanIni = useMemo(
    () => expensesOperasionalBulanIni.reduce((sum, e) => sum + e.nominal, 0),
    [expensesOperasionalBulanIni]
  );
  const labaBersihBulanIni = labaKotorBulanIni - totalExpensesBulanIni;
  const marginBersihBulanIni = omsetBulanIni > 0 ? (labaBersihBulanIni / omsetBulanIni) * 100 : 0;
  const produkBelumDiisiBulanIni = useMemo(
    () => produkModalBelumDiisi(paidOrdersThisMonth),
    [paidOrdersThisMonth, missingModalIds, orderModalMap]
  );
  const jamBulanIniCounts = useMemo(
    () => pesananPerJam(paidOrdersThisMonth),
    [paidOrdersThisMonth]
  );
  const pengeluaranKategoriBulanIni = useMemo(
    () => pengeluaranPerKategori(expensesOperasionalBulanIni),
    [expensesOperasionalBulanIni]
  );

  // Data Tab Bulanan
  const monthOptions = useMemo(() => {
    const opts: string[] = [];
    let cur = LAPORAN_BULANAN_MULAI;
    while (cur <= currentMonthKey) {
      opts.push(cur);
      cur = geserBulanKey(cur, 1);
    }
    return opts.reverse();
  }, [currentMonthKey]);

  const ordersSelectedMonth = useMemo(
    () => paidOrders.filter((o) => toWita(o.created_at).bulanKey === selectedMonth),
    [paidOrders, selectedMonth]
  );
  const omsetSelectedMonth = useMemo(
    () => ordersSelectedMonth.reduce((sum, o) => sum + o.total, 0),
    [ordersSelectedMonth]
  );
  const hppSelectedMonth = useMemo(
    () => hitungHPP(ordersSelectedMonth),
    [ordersSelectedMonth, orderModalMap, menuModalMap]
  );
  const labaKotorSelectedMonth = omsetSelectedMonth - hppSelectedMonth;
  const marginKotorSelectedMonth =
    omsetSelectedMonth > 0 ? (labaKotorSelectedMonth / omsetSelectedMonth) * 100 : 0;
  const expensesSelectedMonth = useMemo(
    () => expenses.filter((e) => toWita(e.tanggal).bulanKey === selectedMonth),
    [expenses, selectedMonth]
  );
  const expensesOperasionalSelectedMonth = useMemo(
    () => expensesSelectedMonth.filter((e) => mengurangiUntung(e.kategori)),
    [expensesSelectedMonth]
  );
  const totalExpensesSelectedMonth = useMemo(
    () => expensesOperasionalSelectedMonth.reduce((sum, e) => sum + e.nominal, 0),
    [expensesOperasionalSelectedMonth]
  );
  const labaBersihSelectedMonth = labaKotorSelectedMonth - totalExpensesSelectedMonth;
  const marginBersihSelectedMonth =
    omsetSelectedMonth > 0 ? (labaBersihSelectedMonth / omsetSelectedMonth) * 100 : 0;
  const menuTerlarisSelectedMonth = useMemo(
    () => topMenu(ordersSelectedMonth, 5),
    [ordersSelectedMonth]
  );
  const produkBelumDiisiSelectedMonth = useMemo(
    () => produkModalBelumDiisi(ordersSelectedMonth),
    [ordersSelectedMonth, missingModalIds, orderModalMap]
  );

  const prevMonthKey = useMemo(() => geserBulanKey(selectedMonth, -1), [selectedMonth]);
  const hasPrevMonthData = prevMonthKey >= LAPORAN_BULANAN_MULAI;
  const omsetPrevMonth = useMemo(
    () =>
      hasPrevMonthData
        ? paidOrders
            .filter((o) => toWita(o.created_at).bulanKey === prevMonthKey)
            .reduce((sum, o) => sum + o.total, 0)
        : 0,
    [paidOrders, prevMonthKey, hasPrevMonthData]
  );
  const omsetPerubahanPersen =
    hasPrevMonthData && omsetPrevMonth > 0
      ? Math.round(((omsetSelectedMonth - omsetPrevMonth) / omsetPrevMonth) * 100)
      : null;

  const dailySelectedMonth = useMemo(
    () => omsetPerHari(ordersSelectedMonth, selectedMonth),
    [ordersSelectedMonth, selectedMonth]
  );
  const bestDaySelectedMonth = useMemo(
    () => hariTerbaik(dailySelectedMonth),
    [dailySelectedMonth]
  );
  const hourlySelectedMonth = useMemo(
    () => pesananPerJam(ordersSelectedMonth),
    [ordersSelectedMonth]
  );
  const busiestHourSelectedMonth = useMemo(
    () => jamTersibuk(hourlySelectedMonth),
    [hourlySelectedMonth]
  );
  const ringkasanJamSelectedMonth = useMemo(
    () => ringkasJamRamai(hourlySelectedMonth),
    [hourlySelectedMonth]
  );
  const metodeBayarSelectedMonth = useMemo(
    () => perMetodeBayar(ordersSelectedMonth),
    [ordersSelectedMonth]
  );
  const pengeluaranKategoriSelectedMonth = useMemo(
    () => pengeluaranPerKategori(expensesOperasionalSelectedMonth),
    [expensesOperasionalSelectedMonth]
  );

  const jumlahHariBerjalan = useMemo(() => {
    if (selectedMonth === currentMonthKey) {
      return Math.max(1, toWita(new Date().toISOString()).tanggal);
    }
    return jumlahHariDalamBulan(selectedMonth);
  }, [selectedMonth, currentMonthKey]);

  const tren6Bulan = useMemo(() => {
    const keys: string[] = [];
    for (let i = 5; i >= 0; i--) {
      const k = geserBulanKey(selectedMonth, -i);
      if (k >= LAPORAN_BULANAN_MULAI) keys.push(k);
    }
    return keys.map((mk) => {
      const monthOrders = paidOrders.filter((o) => toWita(o.created_at).bulanKey === mk);
      const omset = monthOrders.reduce((s, o) => s + o.total, 0);
      const hpp = hitungHPP(monthOrders);
      const exp = expenses
        .filter((e) => toWita(e.tanggal).bulanKey === mk && mengurangiUntung(e.kategori))
        .reduce((s, e) => s + e.nominal, 0);
      const labaBersih = omset - hpp - exp;
      return {
        bulanKey: mk,
        label: bulanLabelSingkat(mk),
        omset,
        labaBersih,
      };
    });
  }, [selectedMonth, paidOrders, expenses, orderModalMap, menuModalMap]);

  // Data RingkasanPembayaran (semua status)
  const ordersHariIniAll = useMemo(
    () => orders.filter((o) => toWita(o.created_at).hariKey === todayWita),
    [orders, todayWita]
  );
  const ordersKemarinAll = useMemo(
    () => orders.filter((o) => toWita(o.created_at).hariKey === yesterdayWita),
    [orders, yesterdayWita]
  );
  const ordersBulanIniAll = useMemo(
    () => orders.filter((o) => toWita(o.created_at).bulanKey === currentMonthKey),
    [orders, currentMonthKey]
  );
  const ordersSelectedMonthAll = useMemo(
    () => orders.filter((o) => toWita(o.created_at).bulanKey === selectedMonth),
    [orders, selectedMonth]
  );

  const ringkasanBulanIni = useMemo(
    () =>
      buatRingkasanBulanan({
        orders,
        expenses,
        menuModalMap,
        orderModalMap,
        bulanKey: currentMonthKey,
        bulanMulai: LAPORAN_BULANAN_MULAI,
        menu,
      }),
    [orders, expenses, menuModalMap, orderModalMap, currentMonthKey, menu]
  );

  const ringkasanSelectedMonth = useMemo(
    () =>
      buatRingkasanBulanan({
        orders,
        expenses,
        menuModalMap,
        orderModalMap,
        bulanKey: selectedMonth,
        bulanMulai: LAPORAN_BULANAN_MULAI,
        menu,
      }),
    [orders, expenses, menuModalMap, orderModalMap, selectedMonth, menu]
  );

  const hppPrevMonth = useMemo(
    () =>
      hasPrevMonthData
        ? hitungHPP(
            paidOrders.filter((o) => toWita(o.created_at).bulanKey === prevMonthKey)
          )
        : 0,
    [hasPrevMonthData, paidOrders, prevMonthKey, orderModalMap, menuModalMap]
  );
  const labaKotorPrevMonth = omsetPrevMonth - hppPrevMonth;
  const deltaLabaKotor =
    ringkasanSelectedMonth.bulanLalu && hasPrevMonthData
      ? labaKotorSelectedMonth - labaKotorPrevMonth
      : null;
  const deltaLabaBersih = ringkasanSelectedMonth.bulanLalu
    ? labaBersihSelectedMonth - ringkasanSelectedMonth.bulanLalu.labaBersih
    : null;
  const deltaTransaksiPersen =
    ringkasanSelectedMonth.bulanLalu &&
    ringkasanSelectedMonth.bulanLalu.jumlahTransaksi > 0
      ? Math.round(
          ((ordersSelectedMonth.length -
            ringkasanSelectedMonth.bulanLalu.jumlahTransaksi) /
            ringkasanSelectedMonth.bulanLalu.jumlahTransaksi) *
            100
        )
      : null;

  const rataItemPerPesananSelectedMonth = useMemo(() => {
    if (ordersSelectedMonth.length === 0) return 0;
    const totalQty = ordersSelectedMonth.reduce(
      (sum, o) => sum + o.items.reduce((s, it) => s + it.qty, 0),
      0
    );
    return totalQty / ordersSelectedMonth.length;
  }, [ordersSelectedMonth]);

  const perkiraanOmsetAkhirBulan = useMemo(() => {
    if (selectedMonth !== currentMonthKey || jumlahHariBerjalan < 5) return null;
    const totalHariBulan = jumlahHariDalamBulan(selectedMonth);
    return (omsetSelectedMonth / jumlahHariBerjalan) * totalHariBulan;
  }, [selectedMonth, currentMonthKey, jumlahHariBerjalan, omsetSelectedMonth]);

  const polaHariMinggu = useMemo(
    () => omsetPerHariDalamMinggu(orders, selectedMonth, todayWita),
    [orders, selectedMonth, todayWita]
  );

  const bestWeekdayIdx = useMemo(() => {
    let bestIdx = -1;
    let bestVal = 0;
    polaHariMinggu.forEach((item, idx) => {
      if (item.rataOmset > bestVal) {
        bestVal = item.rataOmset;
        bestIdx = idx;
      }
    });
    return bestIdx >= 0 ? bestIdx : undefined;
  }, [polaHariMinggu]);

  async function handleAddExpense() {
    const nominalNum = Number(expNominal);
    if (!expKategori.trim() || !nominalNum || nominalNum <= 0) {
      alert("Isi kategori dan nominal pengeluaran dengan benar.");
      return;
    }
    setSavingExpense(true);
    try {
      await addExpense(expKategori.trim(), nominalNum, expKeterangan.trim());
      setExpKategori("");
      setExpNominal("");
      setExpKeterangan("");
      setShowAddExpense(false);
      setRefreshing(true);
      const expList = await getExpenses();
      setExpenses(expList);
      setRefreshing(false);
    } catch (err) {
      console.error(err);
      alert("Gagal menyimpan pengeluaran. Coba lagi.");
    } finally {
      setSavingExpense(false);
    }
  }

  function openEditExpense(item: Expense) {
    if (!isSuper) return;
    const hariWita = toWita(item.tanggal).hariKey;
    setEditExpKategori(item.kategori);
    setEditExpNominal(String(item.nominal));
    setEditExpKeterangan(item.keterangan ?? "");
    setEditExpTanggal(hariWita);
    setEditExpTanggalAwal(hariWita);
    setEditExpenseError(null);
    setEditingExpense(item);
  }

  function closeEditExpense() {
    if (savingEditExpense) return;
    setEditingExpense(null);
    setEditExpenseError(null);
  }

  async function handleSaveEditExpense() {
    if (!isSuper || !editingExpense) return;
    const nominalNum = Number(editExpNominal);
    if (!editExpKategori.trim() || !nominalNum || nominalNum <= 0) {
      setEditExpenseError("Isi kategori dan nominal pengeluaran dengan benar.");
      return;
    }
    const tanggalDiubah = editExpTanggal !== editExpTanggalAwal;
    if (tanggalDiubah && !/^\d{4}-\d{2}-\d{2}$/.test(editExpTanggal)) {
      setEditExpenseError("Pilih tanggal transaksi yang valid.");
      return;
    }
    setSavingEditExpense(true);
    setEditExpenseError(null);
    try {
      await updateExpense(editingExpense.id, {
        kategori: editExpKategori.trim(),
        nominal: nominalNum,
        keterangan: editExpKeterangan.trim(),
        ...(tanggalDiubah ? { tanggal: `${editExpTanggal}T12:00:00+08:00` } : {}),
      });
      setRefreshing(true);
      const expList = await getExpenses();
      setExpenses(expList);
      setRefreshing(false);
      setEditingExpense(null);
    } catch (err) {
      console.error(err);
      setRefreshing(false);
      setEditExpenseError("Gagal menyimpan perubahan pengeluaran. Coba lagi.");
    } finally {
      setSavingEditExpense(false);
    }
  }

  function openDeleteExpense(item: Expense) {
    if (!isSuper) return;
    setDeleteExpenseError(null);
    setDeletingExpense(item);
  }

  function closeDeleteExpense() {
    if (deletingExpenseBusy) return;
    setDeletingExpense(null);
    setDeleteExpenseError(null);
  }

  async function handleConfirmDeleteExpense() {
    if (!isSuper || !deletingExpense) return;
    setDeletingExpenseBusy(true);
    setDeleteExpenseError(null);
    try {
      await deleteExpense(deletingExpense.id);
      setRefreshing(true);
      const expList = await getExpenses();
      setExpenses(expList);
      setRefreshing(false);
      setDeletingExpense(null);
    } catch (err) {
      console.error(err);
      setRefreshing(false);
      setDeleteExpenseError("Gagal menghapus pengeluaran. Coba lagi.");
    } finally {
      setDeletingExpenseBusy(false);
    }
  }

  function renderRingkasanLaba(params: {
    title: string;
    subtitle?: string;
    badge: string;
    omset: number;
    hpp: number;
    labaKotor: number;
    marginKotor: number;
    biaya: number;
    pengeluaranKategori: { label: string; jumlah: number; total: number; persen: number }[];
    labaBersih: number;
    marginBersih: number;
  }) {
    const grossBarWidth = Math.max(0, Math.min(100, params.marginKotor));
    const netBarWidth = Math.max(0, Math.min(100, Math.abs(params.marginBersih)));
    return (
      <SectionCard title={params.title} subtitle={params.subtitle} badge={params.badge}>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between items-baseline gap-3">
            <span className="min-w-0 break-words">Penjualan (Omset)</span>
            <span className="font-sans tabular-nums text-right shrink-0 whitespace-nowrap">
              {formatRupiah(params.omset)}
            </span>
          </div>
          <div className="flex justify-between items-baseline gap-3">
            <span className="min-w-0 break-words">HPP (modal barang terjual)</span>
            <span className="font-sans tabular-nums text-right shrink-0 whitespace-nowrap">
              -{formatRupiah(params.hpp)}
            </span>
          </div>
          <div className="flex justify-between items-baseline gap-3 font-semibold pt-2 border-t border-[var(--line)]">
            <span className="min-w-0 break-words">
              Laba Kotor{" "}
              <span className="font-normal text-[var(--walnut-soft)]">
                ({formatPercent(params.marginKotor)})
              </span>
            </span>
            <span
              className={`font-sans tabular-nums text-right shrink-0 whitespace-nowrap ${
                params.labaKotor < 0 ? "text-[var(--red)]" : ""
              }`}
            >
              {formatRupiah(params.labaKotor)}
            </span>
          </div>

          <div className="pt-2 space-y-1.5">
            <div className="font-medium text-[var(--walnut)]">Biaya Operasional</div>
            {params.pengeluaranKategori.length === 0 ? (
              <div className="pl-4 text-xs text-[var(--walnut-soft)]">
                Tidak ada pengeluaran tercatat
              </div>
            ) : (
              params.pengeluaranKategori.map((kat) => (
                <div
                  key={kat.label}
                  className="pl-4 flex justify-between items-baseline gap-3 text-xs sm:text-sm text-[var(--walnut-soft)]"
                >
                  <span className="min-w-0 break-words">{kat.label}</span>
                  <span className="font-sans tabular-nums text-right shrink-0 whitespace-nowrap">
                    {formatRupiah(kat.total)}
                  </span>
                </div>
              ))
            )}
          </div>

          <div className="flex justify-between items-baseline gap-3 pt-1 font-medium">
            <span className="min-w-0 break-words">Total Biaya Operasional</span>
            <span className="font-sans tabular-nums text-right shrink-0 whitespace-nowrap">
              -{formatRupiah(params.biaya)}
            </span>
          </div>

          <div
            className={`flex justify-between items-baseline gap-3 font-bold pt-2.5 border-t-4 border-double border-[var(--line)] ${
              params.labaBersih < 0 ? "text-[var(--red)]" : "text-[var(--forest)]"
            }`}
          >
            <span className="min-w-0 break-words">
              Laba Bersih{" "}
              <span className="font-normal text-[var(--walnut-soft)]">
                ({formatPercent(params.marginBersih)})
              </span>
            </span>
            <span className="font-sans tabular-nums text-right shrink-0 whitespace-nowrap">
              {formatRupiah(params.labaBersih)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--line)]">
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-[var(--walnut-soft)]">
              <span>Margin Kotor</span>
              <span className="font-sans tabular-nums font-semibold text-[var(--walnut)]">
                {formatPercent(params.marginKotor)}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--cream-alt)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--forest)]"
                style={{ width: `${grossBarWidth}%` }}
              />
            </div>
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-[var(--walnut-soft)]">
              <span>Margin Bersih</span>
              <span
                className={`font-sans tabular-nums font-semibold ${
                  params.marginBersih < 0 ? "text-[var(--red)]" : "text-[var(--walnut)]"
                }`}
              >
                {formatPercent(params.marginBersih)}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--cream-alt)] overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  params.marginBersih < 0 ? "bg-[var(--red)]" : "bg-[var(--green-ok)]"
                }`}
                style={{ width: `${netBarWidth}%` }}
              />
            </div>
          </div>
        </div>
      </SectionCard>
    );
  }

  function renderKualitasData(params: {
    badge: string;
    ordersList: Order[];
    omset: number;
    hpp: number;
    biaya: number;
    pengeluaranKategori: { label: string; total: number }[];
    produkBelumDiisiCount: number;
  }) {
    const cakupan = hitungCakupanHPP(
      params.ordersList,
      orderModalMap,
      menuModalMap
    );

    const pesan: string[] = [];
    if (params.omset > 0 && cakupan < 100) {
      const pct = Math.min(99, Math.round(cakupan));
      pesan.push(
        `HPP baru mencakup ${pct}% penjualan; sisanya dihitung Rp0, jadi laba kotor bisa lebih tinggi dari sebenarnya.`
      );
    }
    if (params.ordersList.length > 0 && params.biaya === 0) {
      pesan.push(
        "Belum ada biaya operasional tercatat; untung bersih belum memperhitungkan biaya seperti listrik, gaji, atau sewa."
      );
    }

    return (
      <SectionCard title="Kualitas Data" badge={params.badge}>
        {pesan.length === 0 ? (
          <p className="text-xs sm:text-sm text-[var(--walnut-soft)]">
            {params.produkBelumDiisiCount > 0
              ? "Lihat catatan harga modal produk di bawah."
              : "Kualitas data baik"}
          </p>
        ) : (
          <ul className="space-y-1.5 text-xs sm:text-sm text-[var(--walnut)] list-disc pl-5">
            {pesan.map((teks, idx) => (
              <li key={idx}>{teks}</li>
            ))}
          </ul>
        )}
      </SectionCard>
    );
  }

  function renderKpiSelisihRupiah(params: {
    label: string;
    value: string;
    subtext: string;
    selisih: number | null;
    valueTone: "forest" | "red";
  }) {
    const toneClass =
      params.valueTone === "red"
        ? "text-[var(--red)]"
        : "text-[var(--forest)]";
    return (
      <div className="rounded-2xl border border-[var(--line)] bg-[var(--white)] shadow-sm p-4 flex flex-col gap-1.5 min-w-0">
        <p className="text-[0.6875rem] uppercase tracking-wide font-semibold text-[var(--walnut-soft)]">
          {params.label}
        </p>
        <FitText
          className={`font-sans tabular-nums text-xl md:text-2xl font-bold ${toneClass}`}
          title={params.value}
        >
          {params.value}
        </FitText>
        <div className="flex items-center flex-wrap gap-1.5 mt-auto pt-0.5">
          {params.selisih !== null && (
            <span
              className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold ${
                params.selisih >= 0
                  ? "bg-[var(--green-tint)] text-[var(--green-ok)]"
                  : "bg-[var(--red-tint)] text-[var(--red)]"
              }`}
            >
              {params.selisih >= 0 ? "▲" : "▼"} {formatRupiah(Math.abs(params.selisih))}
            </span>
          )}
          <span className="text-xs text-[var(--walnut-soft)]">{params.subtext}</span>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto p-4 md:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-2">
            <div className="h-8 w-36 rounded-lg bg-[var(--cream-alt)] animate-pulse" />
            <div className="h-4 w-56 rounded-lg bg-[var(--cream-alt)] animate-pulse" />
          </div>
          <div className="h-11 w-28 rounded-xl bg-[var(--cream-alt)] border border-[var(--line)] animate-pulse" />
        </div>

        <div className="border-b border-[var(--line)] pb-3">
          <div className="h-12 w-48 rounded-xl bg-[var(--cream-alt)] animate-pulse" />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl border border-[var(--line)] bg-[var(--white)] p-4 space-y-2.5 animate-pulse"
            >
              <div className="h-3 w-20 rounded bg-[var(--cream-alt)]" />
              <div className="h-7 w-28 rounded bg-[var(--cream-alt)]" />
              <div className="h-3 w-16 rounded bg-[var(--line)]" />
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-[var(--line)] bg-[var(--white)] p-4 md:p-5 space-y-4 animate-pulse">
          <div className="space-y-2">
            <div className="h-5 w-44 rounded bg-[var(--cream-alt)]" />
            <div className="h-3 w-32 rounded bg-[var(--line)]" />
          </div>
          <div className="flex items-end gap-2.5 h-36 border-b border-[var(--line)] pt-4">
            <div className="flex-1 h-16 rounded-t bg-[var(--cream-alt)]" />
            <div className="flex-1 h-24 rounded-t bg-[var(--cream-alt)]" />
            <div className="flex-1 h-12 rounded-t bg-[var(--cream-alt)]" />
            <div className="flex-1 h-28 rounded-t bg-[var(--cream-alt)]" />
            <div className="flex-1 h-20 rounded-t bg-[var(--cream-alt)]" />
            <div className="flex-1 h-32 rounded-t bg-[var(--cream-alt)]" />
            <div className="flex-1 h-24 rounded-t bg-[var(--cream-alt)]" />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--white)] p-4 md:p-5 space-y-4 animate-pulse">
            <div className="h-5 w-40 rounded bg-[var(--cream-alt)]" />
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div className="w-[8.75rem] h-[8.75rem] rounded-full border-[1rem] border-[var(--cream-alt)] shrink-0" />
              <div className="flex-1 w-full space-y-2.5">
                <div className="h-4 w-full rounded bg-[var(--cream-alt)]" />
                <div className="h-4 w-4/5 rounded bg-[var(--line)]" />
                <div className="h-4 w-3/5 rounded bg-[var(--cream-alt)]" />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--line)] bg-[var(--white)] p-4 md:p-5 space-y-4 animate-pulse">
            <div className="h-5 w-40 rounded bg-[var(--cream-alt)]" />
            <div className="space-y-3">
              <div className="h-3 w-full rounded-full bg-[var(--cream-alt)]" />
              <div className="h-3 w-4/5 rounded-full bg-[var(--line)]" />
              <div className="h-3 w-3/5 rounded-full bg-[var(--cream-alt)]" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (loadError && !profile) {
    return (
      <div className="max-w-md mx-auto p-6 text-center space-y-4 text-[var(--walnut)]">
        <div className="rounded-2xl border border-[var(--red)] bg-[var(--red-tint)] p-5 space-y-3">
          <p className="text-sm font-semibold">Data laporan gagal dimuat.</p>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-[var(--red)] text-white text-sm font-semibold disabled:opacity-50"
          >
            {refreshing ? "Memuat..." : "Coba lagi"}
          </button>
        </div>
      </div>
    );
  }

  if (!isSuper) {
    return (
      <div className="max-w-md mx-auto p-6 text-center space-y-3">
        <p className="text-4xl">🔒</p>
        <h1 className="font-display text-xl font-bold text-[var(--forest)]">
          Khusus Super Admin
        </h1>
        <p className="text-sm text-[var(--walnut-soft)]">
          Halaman Laporan hanya bisa diakses oleh Super Admin. Data omset harian dan menu
          terlaris tetap bisa dilihat lewat Dashboard.
        </p>
        <Link
          href="/admin"
          className="inline-block mt-2 text-sm font-semibold text-[var(--rust)] hover:underline"
        >
          ← Kembali ke Dashboard
        </Link>
      </div>
    );
  }

  const selected7Idx = last7DayKeys.indexOf(selectedHari);

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-6 space-y-5 text-[var(--walnut)]">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-[var(--forest-dark)] tracking-tight">
            Laporan
          </h1>
          <p className="text-sm text-[var(--walnut-soft)] mt-0.5">
            Ringkasan penjualan dan keuangan warung
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {lastUpdatedWita && (
            <span className="text-xs text-[var(--walnut-soft)]">
              {`Diperbarui ${lastUpdatedWita} WITA`}
            </span>
          )}
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[var(--line)] bg-[var(--white)] text-sm font-semibold text-[var(--forest)] hover:bg-[var(--cream)] disabled:opacity-50"
          >
            {refreshing ? "Memuat..." : "Segarkan"}
          </button>
        </div>
      </div>

      {loadError && (
        <div className="rounded-2xl border border-[var(--red)] bg-[var(--red-tint)] p-4 text-sm text-[var(--walnut)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <span>Data laporan gagal dimuat.</span>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--red)] text-white text-xs sm:text-sm font-semibold disabled:opacity-50 shrink-0"
          >
            {refreshing ? "Memuat..." : "Coba lagi"}
          </button>
        </div>
      )}

      <div className="sticky top-[var(--admin-topbar-h)] z-10 -mx-4 px-4 md:-mx-6 md:px-6 py-2.5 bg-[var(--cream)] border-b border-[var(--line)]">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-grid grid-cols-2 gap-1 rounded-xl bg-[var(--cream-alt)] p-1 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab("harian")}
              className={`min-h-[44px] px-4 rounded-lg text-sm font-semibold transition ${
                activeTab === "harian"
                  ? "bg-[var(--forest)] text-white shadow-sm"
                  : "text-[var(--walnut-soft)]"
              }`}
            >
              Harian
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("bulanan")}
              className={`min-h-[44px] px-4 rounded-lg text-sm font-semibold transition ${
                activeTab === "bulanan"
                  ? "bg-[var(--forest)] text-white shadow-sm"
                  : "text-[var(--walnut-soft)]"
              }`}
            >
              Bulanan
            </button>
          </div>

          {activeTab === "bulanan" && (
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              aria-label="Pilih bulan laporan"
              className="flex-1 min-w-[9.5rem] min-h-[44px] rounded-xl border border-[var(--line)] bg-[var(--white)] px-3 py-2 text-base md:text-sm font-medium text-[var(--walnut)]"
            >
              {monthOptions.map((mk) => (
                <option key={mk} value={mk}>
                  {bulanLabel(mk)}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {activeTab === "harian" && (
        <div className="space-y-5">
          <h2 className="text-[0.6875rem] uppercase tracking-wider font-semibold text-[var(--walnut-soft)] pt-1">
            Hari ini dan 7 hari
          </h2>

          <div ref={laporanTanggalRef} className="scroll-mt-[calc(var(--admin-topbar-h)+4.5rem)]">
            <LaporanPerTanggal
              orders={orders}
              expenses={expenses}
              menuModalMap={menuModalMap}
              orderModalMap={orderModalMap}
              hariKey={selectedHari}
              onChangeHari={setSelectedHari}
            />
          </div>

          <SectionCard
            title="Omset 7 Hari Terakhir"
            subtitle={`Total ${formatRupiah(totalOmset7Hari)}`}
            badge="7 hari"
          >
            <BarChart
              ariaLabel={(() => {
                const maxIdx = dayRevenue.reduce(
                  (best, val, i) => (val > dayRevenue[best] ? i : best),
                  0
                );
                if ((dayRevenue[maxIdx] ?? 0) <= 0) return "Omset 7 hari terakhir";
                const [y, m, d] = last7DayKeys[maxIdx].split("-").map(Number);
                const hari = [
                  "Minggu",
                  "Senin",
                  "Selasa",
                  "Rabu",
                  "Kamis",
                  "Jumat",
                  "Sabtu",
                ][new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
                return `Omset 7 hari terakhir, tertinggi ${hari}`;
              })()}
              series={[{ name: "Omset", color: "var(--forest)" }]}
              highlightIndex={selected7Idx >= 0 ? selected7Idx : undefined}
              highlightColor="var(--rust)"
              formatValue={formatRupiah}
              onBarClick={(idx) => {
                const dk = last7DayKeys[idx];
                if (!dk) return;
                setSelectedHari(dk);
                laporanTanggalRef.current?.scrollIntoView({
                  behavior: "smooth",
                  block: "start",
                });
              }}
              items={last7DayKeys.map((dk, idx) => ({
                label: hariSingkatWita(dk),
                values: [dayRevenue[idx]],
                tooltip: `${dk}: ${formatRupiah(dayRevenue[idx])}`,
              }))}
            />
            <p className="text-xs text-[var(--walnut-soft)]">
              Ketuk batang untuk melihat rincian hari itu
            </p>
          </SectionCard>

          <RingkasanPembayaran
            periods={[
              { key: "hari", label: "Hari Ini", orders: ordersHariIniAll },
              { key: "kemarin", label: "Kemarin", orders: ordersKemarinAll },
              { key: "bulan", label: "Bulan Ini", orders: ordersBulanIniAll },
            ]}
          />

          <section className="grid grid-cols-2 gap-3">
            <KpiCard
              label="Total Omset (Semua Waktu)"
              value={formatRupiah(totalOmset)}
              subtext="Semua waktu"
              valueTone="forest"
            />
            <KpiCard
              label="Jumlah Transaksi (Semua Waktu)"
              value={String(jumlahTransaksi)}
              subtext="Semua waktu"
              valueTone="forest"
            />
          </section>

          <h2 className="text-[0.6875rem] uppercase tracking-wider font-semibold text-[var(--walnut-soft)] pt-2">
            Bulan ini
          </h2>

          <RingkasanSingkat
            periodeLabel={bulanLabel(currentMonthKey)}
            omset={omsetBulanIni}
            hpp={hppBulanIni}
            biaya={totalExpensesBulanIni}
            labaBersih={labaBersihBulanIni}
            jumlahTransaksi={paidOrdersThisMonth.length}
            diLuarModal={ringkasanBulanIni.diLuarModal}
            modalBelumLengkap={
              produkBelumDiisiBulanIni.length > 0 ||
              (omsetBulanIni > 0 &&
                hitungCakupanHPP(paidOrdersThisMonth, orderModalMap, menuModalMap) < 100)
            }
          />

          {renderKualitasData({
            badge: "Bulan ini",
            ordersList: paidOrdersThisMonth,
            omset: omsetBulanIni,
            hpp: hppBulanIni,
            biaya: totalExpensesBulanIni,
            pengeluaranKategori: ringkasanBulanIni.pengeluaranKategori,
            produkBelumDiisiCount: produkBelumDiisiBulanIni.length,
          })}

          {produkBelumDiisiBulanIni.length > 0 && (
            <div className="rounded-2xl border border-[var(--amber)] bg-[var(--amber-tint)] p-4 text-sm text-[var(--walnut)]">
              ⚠️ Harga modal belum diisi untuk: <b>{produkBelumDiisiBulanIni.join(", ")}</b>. Laba
              kotor & bersih bulan ini bisa lebih tinggi dari angka sebenarnya sampai modal produk ini diisi
              di halaman Kelola Menu.
            </div>
          )}

          <LipatanRincian
            judul="Rincian Laba Bulan Ini"
            keterangan="Laba kotor, biaya, dan laba bersih per kategori"
          >
          {paidOrdersThisMonth.length === 0 ? (
            <SectionCard
              title="Ringkasan Laba, Bulan Ini"
              subtitle={bulanLabel(currentMonthKey)}
              badge="Bulan ini"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <p className="text-sm text-[var(--walnut-soft)]">
                  Bulan baru, belum ada transaksi.
                </p>
                {geserBulanKey(currentMonthKey, -1) >= LAPORAN_BULANAN_MULAI && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedMonth(geserBulanKey(currentMonthKey, -1));
                      setActiveTab("bulanan");
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-[var(--line)] bg-[var(--cream)] text-sm font-semibold text-[var(--forest)] hover:bg-[var(--cream-alt)] shrink-0 self-start sm:self-auto"
                  >
                    {`Lihat ${bulanLabel(geserBulanKey(currentMonthKey, -1))}`}
                  </button>
                )}
              </div>
            </SectionCard>
          ) : (
            renderRingkasanLaba({
              title: "Ringkasan Laba, Bulan Ini",
              subtitle: bulanLabel(currentMonthKey),
              badge: "Bulan ini",
              omset: omsetBulanIni,
              hpp: hppBulanIni,
              labaKotor: labaKotorBulanIni,
              marginKotor: marginKotorBulanIni,
              biaya: totalExpensesBulanIni,
              pengeluaranKategori: ringkasanBulanIni.pengeluaranKategori,
              labaBersih: labaBersihBulanIni,
              marginBersih: marginBersihBulanIni,
            })
          )}
          </LipatanRincian>

          <LipatanRincian
            judul="Menu Terlaris dan Jam Tersibuk"
            keterangan="Menu yang paling laku dan jam ramai"
          >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <SectionCard
              title="Menu Terlaris (Top 5)"
              subtitle="Sepanjang waktu"
              badge="Semua waktu"
            >
              <HBarList
                ariaLabel={
                  menuTerlaris.length > 0
                    ? `Menu terlaris sepanjang waktu, tertinggi ${menuTerlaris[0][0]} (${menuTerlaris[0][1]} terjual)`
                    : "Menu terlaris sepanjang waktu"
                }
                items={menuTerlaris.map(([label, value]) => ({ label, value }))}
              />
            </SectionCard>

            <SectionCard
              title="Jam Tersibuk, Bulan Ini"
              subtitle="Pesanan lunas per jam (WITA)"
              badge="Bulan ini"
            >
              <JamRamai counts={jamBulanIniCounts} />
            </SectionCard>
          </div>
          </LipatanRincian>

          <SectionCard
            title="Biaya Operasional Bulan Ini"
            subtitle={`${expensesOperasionalBulanIni.length} item biaya operasional${refreshing ? " - memuat ulang..." : ""}`}
            badge="Bulan ini"
            action={
              <button
                type="button"
                onClick={() => setShowAddExpense((v) => !v)}
                className="min-h-[44px] px-3 rounded-lg border border-[var(--line)] bg-[var(--cream)] text-sm font-semibold text-[var(--rust)]"
              >
                {showAddExpense ? "Batal" : "+ Tambah Pengeluaran"}
              </button>
            }
          >
            <DonutChart
              ariaLabel={
                pengeluaranKategoriBulanIni.length > 0
                  ? `Pengeluaran bulan ini per kategori, terbesar ${pengeluaranKategoriBulanIni[0].label}`
                  : "Pengeluaran bulan ini per kategori"
              }
              centerLabel="Total"
              centerValue={formatRupiah(totalExpensesBulanIni)}
              formatValue={formatRupiah}
              data={pengeluaranKategoriBulanIni.map((item) => ({
                ...item,
                color: warnaKategoriPengeluaran(item.label),
              }))}
            />

            {showAddExpense && (
              <div className="space-y-2.5 rounded-xl border border-[var(--line)] bg-[var(--cream)] p-3.5">
                <select
                  value={expKategori}
                  onChange={(e) => setExpKategori(e.target.value)}
                  className="w-full rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2.5 text-base md:text-sm"
                >
                  <option value="">Pilih kategori</option>
                  <optgroup label={LABEL_KELOMPOK.operasional}>
                    {KATEGORI_OPERASIONAL.map((k) => (
                      <option key={k.value} value={k.value}>
                        {k.label}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label={LABEL_KELOMPOK.di_luar_modal}>
                    {KATEGORI_DI_LUAR_MODAL.map((k) => (
                      <option key={k.value} value={k.value}>
                        {k.label}
                      </option>
                    ))}
                  </optgroup>
                </select>
                <input
                  type="number"
                  placeholder="Nominal"
                  value={expNominal}
                  onChange={(e) => setExpNominal(e.target.value)}
                  className="w-full rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2.5 text-base md:text-sm"
                />
                <input
                  type="text"
                  placeholder="Keterangan (opsional)"
                  value={expKeterangan}
                  onChange={(e) => setExpKeterangan(e.target.value)}
                  className="w-full rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2.5 text-base md:text-sm"
                />
                <button
                  type="button"
                  onClick={handleAddExpense}
                  disabled={savingExpense}
                  className="w-full min-h-[44px] rounded-lg bg-[var(--forest)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--forest-dark)] disabled:opacity-60"
                >
                  {savingExpense ? "Menyimpan..." : "Simpan Pengeluaran"}
                </button>
              </div>
            )}

            <div>
              <DaftarPengeluaran
                items={expensesThisMonth}
                namaPengguna={namaPengguna}
                onUbah={openEditExpense}
                onHapus={openDeleteExpense}
                emptyText="Belum ada pengeluaran bulan ini."
                dilipat
              />
            </div>
          </SectionCard>

          {ringkasanBulanIni.diLuarModal > 0 && (
            <SectionCard
              title="Di luar modal bulan ini"
              subtitle={bulanLabel(currentMonthKey)}
              badge="Bulan ini"
            >
              <DiLuarModal
                total={ringkasanBulanIni.diLuarModal}
                items={ringkasanBulanIni.diLuarModalKategori}
              />
            </SectionCard>
          )}
        </div>
      )}

      {activeTab === "bulanan" && (
        <div className="space-y-5">
          <RingkasanSingkat
            periodeLabel={bulanLabel(selectedMonth)}
            omset={omsetSelectedMonth}
            hpp={hppSelectedMonth}
            biaya={totalExpensesSelectedMonth}
            labaBersih={labaBersihSelectedMonth}
            jumlahTransaksi={ordersSelectedMonth.length}
            diLuarModal={ringkasanSelectedMonth.diLuarModal}
            modalBelumLengkap={
              produkBelumDiisiSelectedMonth.length > 0 ||
              (omsetSelectedMonth > 0 &&
                hitungCakupanHPP(ordersSelectedMonth, orderModalMap, menuModalMap) < 100)
            }
          />

          <SectionCard
            title="Ekspor Laporan"
            subtitle={bulanLabel(selectedMonth)}
            badge="Bulan terpilih"
          >
            <Link
              href={`/admin/pengaturan/backup?bulan=${selectedMonth}`}
              className="inline-flex w-full sm:w-auto items-center justify-center min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--forest)] text-white text-sm font-semibold hover:bg-[var(--forest-dark)] text-center"
            >
              Unduh Laporan (PDF, Excel, Gambar)
            </Link>
          </SectionCard>

          {renderKualitasData({
            badge: "Bulan terpilih",
            ordersList: ordersSelectedMonth,
            omset: omsetSelectedMonth,
            hpp: hppSelectedMonth,
            biaya: totalExpensesSelectedMonth,
            pengeluaranKategori: ringkasanSelectedMonth.pengeluaranKategori,
            produkBelumDiisiCount: produkBelumDiisiSelectedMonth.length,
          })}

          {produkBelumDiisiSelectedMonth.length > 0 && (
            <div className="rounded-2xl border border-[var(--amber)] bg-[var(--amber-tint)] p-4 text-sm text-[var(--walnut)]">
              ⚠️ Harga modal belum diisi untuk: <b>{produkBelumDiisiSelectedMonth.join(", ")}</b>. Laba
              kotor & bersih bulan ini bisa lebih tinggi dari angka sebenarnya.
            </div>
          )}

          <LipatanRincian
            judul="Rincian Laba dan Angka Lain"
            keterangan="Laba kotor, laba bersih, rata-rata per pesanan, hari terbaik"
          >
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <KpiCard
              label="Omset"
              value={formatRupiah(omsetSelectedMonth)}
              deltaPercent={omsetPerubahanPersen}
              subtext={omsetPerubahanPersen !== null ? `vs ${bulanLabel(prevMonthKey)}` : bulanLabel(selectedMonth)}
              valueTone="forest"
            />
            {renderKpiSelisihRupiah({
              label: "Laba Kotor",
              value: formatRupiah(labaKotorSelectedMonth),
              subtext: `Margin ${formatPercent(marginKotorSelectedMonth)}`,
              selisih: deltaLabaKotor,
              valueTone: labaKotorSelectedMonth < 0 ? "red" : "forest",
            })}
            {renderKpiSelisihRupiah({
              label: "Laba Bersih",
              value: formatRupiah(labaBersihSelectedMonth),
              subtext: `Margin ${formatPercent(marginBersihSelectedMonth)}`,
              selisih: deltaLabaBersih,
              valueTone: labaBersihSelectedMonth < 0 ? "red" : "forest",
            })}
            <KpiCard
              label="Jumlah Transaksi"
              value={String(ordersSelectedMonth.length)}
              deltaPercent={deltaTransaksiPersen}
              subtext={bulanLabel(selectedMonth)}
              valueTone="forest"
            />
          </section>

          {renderRingkasanLaba({
            title: "Ringkasan Laba",
            subtitle: bulanLabel(selectedMonth),
            badge: "Bulan terpilih",
            omset: omsetSelectedMonth,
            hpp: hppSelectedMonth,
            labaKotor: labaKotorSelectedMonth,
            marginKotor: marginKotorSelectedMonth,
            biaya: totalExpensesSelectedMonth,
            pengeluaranKategori: ringkasanSelectedMonth.pengeluaranKategori,
            labaBersih: labaBersihSelectedMonth,
            marginBersih: marginBersihSelectedMonth,
          })}

          <section className="grid grid-cols-2 lg:grid-cols-3 gap-3">
            <KpiCard
              label="Rata-rata per Pesanan"
              value={formatRupiah(rataRataPerPesanan(omsetSelectedMonth, ordersSelectedMonth.length))}
              subtext={bulanLabel(selectedMonth)}
            />
            <KpiCard
              label="Rata-rata Pesanan / Hari"
              value={(ordersSelectedMonth.length / jumlahHariBerjalan).toFixed(1)}
              subtext={`Dari ${jumlahHariBerjalan} hari`}
            />
            <KpiCard
              label="Rata-rata Item per Pesanan"
              value={rataItemPerPesananSelectedMonth.toFixed(1)}
              subtext="Item per pesanan"
            />
            <KpiCard
              label="Hari Terbaik"
              value={bestDaySelectedMonth ? `Tgl ${bestDaySelectedMonth.tanggal}` : "—"}
              subtext={
                bestDaySelectedMonth
                  ? formatRupiah(bestDaySelectedMonth.omset)
                  : "Belum ada data"
              }
              valueTone="forest"
            />
            <KpiCard
              label="Jam Tersibuk"
              value={
                ringkasanJamSelectedMonth.puncak.length > 0
                  ? `${String(ringkasanJamSelectedMonth.puncak[0]).padStart(2, "0")}.00-${String(ringkasanJamSelectedMonth.puncak[0] + 1).padStart(2, "0")}.00`
                  : "-"
              }
              subtext={
                ringkasanJamSelectedMonth.puncak.length > 0
                  ? `${ringkasanJamSelectedMonth.jumlahPuncak} pesanan, WITA${
                      ringkasanJamSelectedMonth.puncak.length > 1
                        ? `, ada ${ringkasanJamSelectedMonth.puncak.length} jam seri`
                        : ""
                    }`
                  : "Belum ada data"
              }
            />
            {perkiraanOmsetAkhirBulan !== null && (
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--white)] shadow-sm p-4 flex flex-col gap-1.5 min-w-0">
                <div className="flex items-center justify-between gap-1.5">
                  <p className="text-[0.6875rem] uppercase tracking-wide font-semibold text-[var(--walnut-soft)]">
                    Perkiraan Omset Akhir Bulan
                  </p>
                  <span className="inline-flex items-center rounded-full bg-[var(--cream-alt)] text-[var(--walnut-soft)] px-2 py-0.5 text-[0.6875rem] font-semibold uppercase tracking-wide shrink-0">
                    Perkiraan
                  </span>
                </div>
                <FitText
                  className="font-sans tabular-nums text-xl md:text-2xl font-bold text-[var(--forest)]"
                  title={formatRupiah(perkiraanOmsetAkhirBulan)}
                >
                  {formatRupiah(perkiraanOmsetAkhirBulan)}
                </FitText>
                <p className="text-xs text-[var(--walnut-soft)] mt-auto pt-0.5">
                  perkiraan kasar berdasarkan rata-rata harian sejauh ini
                </p>
              </div>
            )}
          </section>
          </LipatanRincian>

          <LipatanRincian
            judul="Grafik dan Tren"
            keterangan="Omset harian, pola hari, tren, dan komposisi"
          >
          <SectionCard
            title="Omset Harian"
            subtitle={bulanLabel(selectedMonth)}
            badge="Bulan terpilih"
          >
            <BarChart
              ariaLabel={
                bestDaySelectedMonth
                  ? `Omset harian ${bulanLabel(selectedMonth)}, tertinggi tanggal ${bestDaySelectedMonth.tanggal}`
                  : `Omset harian ${bulanLabel(selectedMonth)}`
              }
              series={[{ name: "Omset", color: "var(--forest)" }]}
              highlightIndex={bestDaySelectedMonth ? bestDaySelectedMonth.tanggal - 1 : undefined}
              highlightColor="var(--rust)"
              formatValue={formatRupiah}
              showValueLabels={false}
              items={dailySelectedMonth.map((item) => ({
                label: String(item.tanggal),
                values: [item.omset],
                tooltip: `Tgl ${item.tanggal}: ${formatRupiah(item.omset)} (${item.jumlah} transaksi)`,
              }))}
            />
          </SectionCard>

          <SectionCard
            title="Pola Hari dalam Seminggu"
            subtitle={`Rata-rata omset Senin - Minggu (${bulanLabel(selectedMonth)})`}
            badge="Bulan terpilih"
          >
            <BarChart
              ariaLabel={
                bestWeekdayIdx !== undefined
                  ? `Pola omset harian ${bulanLabel(selectedMonth)}, tertinggi ${polaHariMinggu[bestWeekdayIdx].hari}`
                  : `Pola omset harian ${bulanLabel(selectedMonth)}`
              }
              series={[{ name: "Rata-rata Omset", color: "var(--forest)" }]}
              highlightIndex={bestWeekdayIdx}
              highlightColor="var(--rust)"
              formatValue={formatRupiah}
              items={polaHariMinggu.map((item) => ({
                label: item.label,
                values: [item.rataOmset],
                tooltip: `${item.hari}: rata-rata ${formatRupiah(item.rataOmset)} (${item.jumlahTransaksi} trx dari ${item.jumlahKemunculan} hari)`,
              }))}
            />
          </SectionCard>

          <SectionCard
            title="Tren Omset dan Laba Bersih"
            subtitle={`Hingga ${bulanLabel(selectedMonth)}`}
            badge="Bulan terpilih"
          >
            <BarChart
              ariaLabel={(() => {
                const bestBulan = tren6Bulan.reduce(
                  (best, cur) => (cur.omset > best.omset ? cur : best),
                  tren6Bulan[0] ?? { label: "", omset: 0 }
                );
                return bestBulan.omset > 0
                  ? `Tren omset dan laba bersih hingga ${bulanLabel(selectedMonth)}, omset tertinggi ${bestBulan.label}`
                  : `Tren omset dan laba bersih hingga ${bulanLabel(selectedMonth)}`;
              })()}
              series={[
                { name: "Omset", color: "var(--forest)" },
                { name: "Laba Bersih", color: "var(--rust)" },
              ]}
              formatValue={formatRupiah}
              items={tren6Bulan.map((b) => ({
                label: b.label,
                values: [b.omset, b.labaBersih],
              }))}
            />
          </SectionCard>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <SectionCard
              title="Komposisi Metode Bayar"
              subtitle={bulanLabel(selectedMonth)}
              badge="Bulan terpilih"
            >
              <DonutChart
                ariaLabel={
                  metodeBayarSelectedMonth.length > 0
                    ? `Komposisi metode bayar ${bulanLabel(selectedMonth)}, terbesar ${metodeBayarSelectedMonth[0].label}`
                    : `Komposisi metode bayar ${bulanLabel(selectedMonth)}`
                }
                centerLabel="Total Omset"
                centerValue={formatRupiah(omsetSelectedMonth)}
                formatValue={formatRupiah}
                data={metodeBayarSelectedMonth.map((item) => ({
                  ...item,
                  color: warnaMetodeBayar(item.label),
                }))}
              />
            </SectionCard>

            <SectionCard
              title="Biaya Operasional per Kategori"
              subtitle={bulanLabel(selectedMonth)}
              badge="Bulan terpilih"
            >
              <DonutChart
                ariaLabel={
                  pengeluaranKategoriSelectedMonth.length > 0
                    ? `Pengeluaran per kategori ${bulanLabel(selectedMonth)}, terbesar ${pengeluaranKategoriSelectedMonth[0].label}`
                    : `Pengeluaran per kategori ${bulanLabel(selectedMonth)}`
                }
                centerLabel="Total"
                centerValue={formatRupiah(totalExpensesSelectedMonth)}
                formatValue={formatRupiah}
                data={pengeluaranKategoriSelectedMonth.map((item) => ({
                  ...item,
                  color: warnaKategoriPengeluaran(item.label),
                }))}
              />
            </SectionCard>
          </div>
          </LipatanRincian>

          <LipatanRincian
            judul="Pembayaran, Menu, dan Pengeluaran"
            keterangan="Metode bayar, menu terlaris, jam tersibuk, rincian biaya"
          >
          <RingkasanPembayaran
            periods={[
              { key: "bulan", label: bulanLabel(selectedMonth), orders: ordersSelectedMonthAll },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <SectionCard
              title="Menu Terlaris"
              subtitle={bulanLabel(selectedMonth)}
              badge="Bulan terpilih"
            >
              <HBarList
                ariaLabel={
                  menuTerlarisSelectedMonth.length > 0
                    ? `Menu terlaris ${bulanLabel(selectedMonth)}, tertinggi ${menuTerlarisSelectedMonth[0][0]} (${menuTerlarisSelectedMonth[0][1]} terjual)`
                    : `Menu terlaris ${bulanLabel(selectedMonth)}`
                }
                emptyText="Belum ada data penjualan bulan ini."
                items={menuTerlarisSelectedMonth.map(([label, value]) => ({ label, value }))}
              />
            </SectionCard>

            <SectionCard
              title="Jam Tersibuk"
              subtitle={`${bulanLabel(selectedMonth)} (WITA)`}
              badge="Bulan terpilih"
            >
              <JamRamai counts={hourlySelectedMonth} />
            </SectionCard>
          </div>

          {ringkasanSelectedMonth.diLuarModal > 0 && (
            <SectionCard
              title="Di luar modal"
              subtitle={bulanLabel(selectedMonth)}
              badge="Bulan terpilih"
            >
              <DiLuarModal
                total={ringkasanSelectedMonth.diLuarModal}
                items={ringkasanSelectedMonth.diLuarModalKategori}
              />
            </SectionCard>
          )}

          <SectionCard
            title="Rincian Pengeluaran"
            subtitle={`${expensesSelectedMonth.length} item · ${bulanLabel(selectedMonth)}`}
            badge="Bulan terpilih"
          >
            <DaftarPengeluaran
              items={expensesSelectedMonth}
              namaPengguna={namaPengguna}
              onUbah={openEditExpense}
              onHapus={openDeleteExpense}
              emptyText="Tidak ada pengeluaran bulan ini."
            />
            <p className="text-xs text-[var(--walnut-soft)] italic">
              Catatan: tombol tambah pengeluaran ada di tab &quot;Harian&quot; — pengeluaran baru selalu tercatat untuk bulan berjalan.
            </p>
          </SectionCard>
          </LipatanRincian>
        </div>
      )}

      <dialog
        ref={editDialogRef}
        onCancel={(e) => {
          if (savingEditExpense) e.preventDefault();
        }}
        onClose={closeEditExpense}
        className="hp-modal-penuh p-0 border-0 bg-[var(--white)] text-[var(--walnut)] backdrop:bg-black/40 w-full h-full max-w-none max-h-none m-0 rounded-none md:m-auto md:h-auto md:max-h-[90vh] md:max-w-md md:rounded-2xl"
      >
        <div className="hp-modal-inner flex flex-col h-full md:h-auto md:max-h-[90vh]">
          <div className="hp-modal-header flex-shrink-0 flex justify-between items-center px-4 py-3 border-b border-[var(--line)] md:px-6">
            <h3 className="text-lg font-semibold text-[var(--forest-dark)]">
              Edit Pengeluaran
            </h3>
            <button
              type="button"
              onClick={closeEditExpense}
              disabled={savingEditExpense}
              aria-label="Tutup"
              className="min-h-[2.75rem] min-w-[2.75rem] flex items-center justify-center text-[var(--walnut-soft)] disabled:opacity-50"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="none"
                className="h-5 w-5"
              >
                <path
                  d="M5 5L15 15M15 5L5 15"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>

          <div className="hp-modal-body flex-1 min-h-0 overflow-y-auto p-4 md:p-6 space-y-3">
            {editExpenseError && (
              <div className="rounded-xl border border-[var(--red)] bg-[var(--red-tint)] px-3 py-2 text-xs text-[var(--red)]">
                {editExpenseError}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-[var(--walnut-soft)] mb-1">
                Kategori
              </label>
              <select
                value={editExpKategori}
                onChange={(e) => setEditExpKategori(e.target.value)}
                className="w-full rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2.5 text-base md:text-sm"
              >
                <option value="">Pilih kategori</option>
                {editingExpense &&
                  !KATEGORI_PENGELUARAN.some(
                    (k) => k.value === editingExpense.kategori
                  ) && (
                    <option value={editingExpense.kategori}>
                      {editingExpense.kategori}
                    </option>
                  )}
                <optgroup label={LABEL_KELOMPOK.operasional}>
                  {KATEGORI_OPERASIONAL.map((k) => (
                    <option key={k.value} value={k.value}>
                      {k.label}
                    </option>
                  ))}
                </optgroup>
                <optgroup label={LABEL_KELOMPOK.di_luar_modal}>
                  {KATEGORI_DI_LUAR_MODAL.map((k) => (
                    <option key={k.value} value={k.value}>
                      {k.label}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--walnut-soft)] mb-1">
                Nominal (Rp)
              </label>
              <input
                type="number"
                placeholder="Nominal"
                value={editExpNominal}
                onChange={(e) => setEditExpNominal(e.target.value)}
                className="w-full font-sans tabular-nums rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2.5 text-base md:text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--walnut-soft)] mb-1">
                Keterangan (opsional)
              </label>
              <input
                type="text"
                placeholder="Keterangan (opsional)"
                value={editExpKeterangan}
                onChange={(e) => setEditExpKeterangan(e.target.value)}
                className="w-full rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2.5 text-base md:text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--walnut-soft)] mb-1">
                Tanggal transaksi (WITA)
              </label>
              <input
                type="date"
                value={editExpTanggal}
                onChange={(e) => setEditExpTanggal(e.target.value)}
                className="w-full font-sans tabular-nums rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2.5 text-base md:text-sm"
              />
            </div>
          </div>

          <div className="hp-modal-footer flex-shrink-0 flex justify-end gap-2 border-t border-[var(--line)] px-4 py-3 md:px-6 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <button
              type="button"
              onClick={closeEditExpense}
              disabled={savingEditExpense}
              className="min-h-[2.75rem] px-4 py-2 rounded-lg text-sm font-semibold border border-[var(--line)] disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSaveEditExpense}
              disabled={savingEditExpense}
              className="min-h-[2.75rem] px-4 py-2 rounded-lg text-sm font-semibold bg-[var(--forest)] text-white hover:bg-[var(--forest-dark)] disabled:opacity-50"
            >
              {savingEditExpense ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </div>
      </dialog>

      <dialog
        ref={deleteDialogRef}
        onCancel={(e) => {
          if (deletingExpenseBusy) e.preventDefault();
        }}
        onClose={closeDeleteExpense}
        className="hp-modal-penuh p-0 border-0 bg-[var(--white)] text-[var(--walnut)] backdrop:bg-black/40 w-full h-full max-w-none max-h-none m-0 rounded-none md:m-auto md:h-auto md:max-h-[90vh] md:max-w-md md:rounded-2xl"
      >
        <div className="hp-modal-inner flex flex-col h-full md:h-auto md:max-h-[90vh]">
          <div className="hp-modal-header flex-shrink-0 flex justify-between items-center px-4 py-3 border-b border-[var(--line)] md:px-6">
            <h3 className="text-lg font-semibold text-[var(--forest-dark)]">
              Hapus Pengeluaran
            </h3>
            <button
              type="button"
              onClick={closeDeleteExpense}
              disabled={deletingExpenseBusy}
              aria-label="Tutup"
              className="min-h-[2.75rem] min-w-[2.75rem] flex items-center justify-center text-[var(--walnut-soft)] disabled:opacity-50"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="none"
                className="h-5 w-5"
              >
                <path
                  d="M5 5L15 15M15 5L5 15"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>

          <div className="hp-modal-body flex-1 min-h-0 overflow-y-auto p-4 md:p-6 space-y-3">
            {deleteExpenseError && (
              <div className="rounded-xl border border-[var(--red)] bg-[var(--red-tint)] px-3 py-2 text-xs text-[var(--red)]">
                {deleteExpenseError}
              </div>
            )}

            <p className="text-sm font-medium text-[var(--walnut)]">
              Hapus pengeluaran ini?
            </p>

            {deletingExpense && (
              <div className="rounded-xl border border-[var(--line)] bg-[var(--cream)] p-3.5 space-y-1">
                <div className="flex justify-between items-baseline gap-3 text-sm">
                  <span className="min-w-0 break-words font-semibold text-[var(--walnut)]">
                    {deletingExpense.kategori}
                  </span>
                  <span className="text-[var(--red)] font-sans tabular-nums font-semibold shrink-0 whitespace-nowrap">
                    -{formatRupiah(deletingExpense.nominal)}
                  </span>
                </div>
                {deletingExpense.keterangan && (
                  <p className="text-xs text-[var(--walnut-soft)] break-words">
                    {deletingExpense.keterangan}
                  </p>
                )}
              </div>
            )}

            {deletingExpense?.kategori === "Gaji" && (
              <div className="rounded-xl border border-[var(--amber)] bg-[var(--amber-tint)] px-3 py-2.5 text-xs text-[var(--amber)]">
                Catatan gaji ini dibuat dari halaman Penggajian. Menghapusnya tidak membatalkan status sudah dibayar di sana.
              </div>
            )}

            <p className="text-xs text-[var(--walnut-soft)]">
              Riwayat perubahan dan penghapusan pengeluaran tetap tersimpan di catatan sistem.
            </p>
          </div>

          <div className="hp-modal-footer flex-shrink-0 flex justify-end gap-2 border-t border-[var(--line)] px-4 py-3 md:px-6 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <button
              type="button"
              onClick={closeDeleteExpense}
              disabled={deletingExpenseBusy}
              className="min-h-[2.75rem] px-4 py-2 rounded-lg text-sm font-semibold border border-[var(--line)] disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleConfirmDeleteExpense}
              disabled={deletingExpenseBusy}
              className="min-h-[2.75rem] px-4 py-2 rounded-lg text-sm font-semibold bg-[var(--red)] text-white disabled:opacity-50"
            >
              {deletingExpenseBusy ? "Menghapus..." : "Ya, Hapus"}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
