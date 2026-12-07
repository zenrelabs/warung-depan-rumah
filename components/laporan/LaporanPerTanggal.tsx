"use client";

import { useMemo } from "react";
import { kelompokKategori } from "@/lib/kategori";
import { hariIniWita, warnaMetodeBayar } from "@/lib/laporan";
import { buatRingkasanHarian, geserHariKey } from "@/lib/ringkasan";
import SectionCard from "@/components/laporan/SectionCard";
import KpiCard from "@/components/laporan/KpiCard";
import DonutChart from "@/components/laporan/DonutChart";
import HBarList from "@/components/laporan/HBarList";
import BarChart from "@/components/laporan/BarChart";
import type { Expense, MenuModalMap, Order, OrderModalMap } from "@/lib/types";

type LaporanPerTanggalProps = {
  orders: Order[];
  expenses: Expense[];
  menuModalMap: MenuModalMap;
  orderModalMap: OrderModalMap;
  hariKey: string;
  onChangeHari: (hariKey: string) => void;
};

const BATAS_BAWAH = "2026-09-01";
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

function formatRupiah(n: number): string {
  const bulat = Math.round(Number.isFinite(n) ? n : 0);
  const abs = Math.abs(bulat).toLocaleString("id-ID");
  return bulat < 0 ? `-Rp ${abs}` : `Rp ${abs}`;
}

function formatTanggalSingkat(hariKey: string): string {
  const [, b, t] = hariKey.split("-").map(Number);
  const bln = BULAN_SINGKAT[(b || 1) - 1] ?? "";
  return `${t} ${bln}`;
}

function validasiHariKey(val: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
  const [y, m, d] = val.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() + 1 === m &&
    dt.getUTCDate() === d
  );
}

export default function LaporanPerTanggal({
  orders,
  expenses,
  menuModalMap,
  orderModalMap,
  hariKey,
  onChangeHari,
}: LaporanPerTanggalProps) {
  const hariIniKey = useMemo(() => hariIniWita(), []);
  const batasAtas = hariIniKey >= BATAS_BAWAH ? hariIniKey : BATAS_BAWAH;
  const kemarinKey = useMemo(() => geserHariKey(hariIniKey, -1), [hariIniKey]);

  const tanggalDipilih = useMemo(() => {
    if (!validasiHariKey(hariKey)) return batasAtas;
    if (hariKey < BATAS_BAWAH) return BATAS_BAWAH;
    if (hariKey > batasAtas) return batasAtas;
    return hariKey;
  }, [hariKey, batasAtas]);

  const ringkasan = useMemo(
    () =>
      buatRingkasanHarian({
        orders,
        expenses,
        menuModalMap,
        orderModalMap,
        hariKey: tanggalDipilih,
      }),
    [orders, expenses, menuModalMap, orderModalMap, tanggalDipilih]
  );

  const jamRamaiData = useMemo(() => {
    let firstHour = -1;
    let lastHour = -1;
    for (let h = 0; h < ringkasan.perJam.length; h++) {
      if (ringkasan.perJam[h] > 0) {
        if (firstHour === -1) firstHour = h;
        lastHour = h;
      }
    }
    if (firstHour === -1) {
      return { items: [], highlightIndex: undefined as number | undefined };
    }
    const items: { label: string; values: number[]; tooltip: string }[] = [];
    let bestIdx = 0;
    let bestCount = -1;
    for (let h = firstHour; h <= lastHour; h++) {
      const count = ringkasan.perJam[h];
      const idx = items.length;
      if (count > bestCount) {
        bestCount = count;
        bestIdx = idx;
      }
      items.push({
        label: String(h).padStart(2, "0"),
        values: [count],
        tooltip: `Jam ${String(h).padStart(2, "0")}:00 WITA — ${count} transaksi`,
      });
    }
    return { items, highlightIndex: bestIdx };
  }, [ringkasan.perJam]);

  function handleChangeTanggal(val: string) {
    if (!val || !validasiHariKey(val)) return;
    if (val < BATAS_BAWAH) {
      onChangeHari(BATAS_BAWAH);
      return;
    }
    if (val > batasAtas) {
      onChangeHari(batasAtas);
      return;
    }
    onChangeHari(val);
  }

  const diBatasBawah = tanggalDipilih <= BATAS_BAWAH;
  const diBatasAtas = tanggalDipilih >= batasAtas;
  const hariIniValid = hariIniKey >= BATAS_BAWAH && hariIniKey <= batasAtas;
  const kemarinValid = kemarinKey >= BATAS_BAWAH && kemarinKey <= batasAtas;
  const isHariIni = hariIniValid && tanggalDipilih === hariIniKey;
  const isKemarin = kemarinValid && tanggalDipilih === kemarinKey;

  const top5Menu = ringkasan.menuTerjual.slice(0, 5);
  const sisaMenu = Math.max(0, ringkasan.menuTerjual.length - 5);
  const transaksiTampil = ringkasan.transaksi.slice(0, 100);
  const sisaTransaksi = Math.max(0, ringkasan.transaksi.length - 100);

  return (
    <SectionCard
      title="Omset per Tanggal"
      subtitle="Lihat tanggal yang belum sempat dibuka"
      badge="Tanggal terpilih"
    >
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => handleChangeTanggal(geserHariKey(tanggalDipilih, -1))}
            disabled={diBatasBawah}
            aria-label="Hari sebelumnya"
            className="flex items-center justify-center h-11 w-11 shrink-0 rounded-lg border border-[var(--line)] bg-[var(--cream)] text-sm font-semibold text-[var(--walnut)] hover:bg-[var(--cream-alt)] disabled:opacity-40 disabled:cursor-not-allowed"
          >
            ←
          </button>

          <input
            type="date"
            min={BATAS_BAWAH}
            max={batasAtas}
            value={tanggalDipilih}
            onChange={(e) => handleChangeTanggal(e.target.value)}
            aria-label="Pilih tanggal laporan"
            className="flex-1 min-w-0 h-11 rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2 text-base md:text-sm font-medium text-[var(--walnut)]"
          />

          <button
            type="button"
            onClick={() => handleChangeTanggal(geserHariKey(tanggalDipilih, 1))}
            disabled={diBatasAtas}
            aria-label="Hari berikutnya"
            className="flex items-center justify-center h-11 w-11 shrink-0 rounded-lg border border-[var(--line)] bg-[var(--cream)] text-sm font-semibold text-[var(--walnut)] hover:bg-[var(--cream-alt)] disabled:opacity-40 disabled:cursor-not-allowed"
          >
            →
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleChangeTanggal(hariIniKey)}
            disabled={!hariIniValid}
            aria-pressed={isHariIni}
            className={`min-h-[44px] px-3.5 rounded-lg border text-xs sm:text-sm font-semibold transition disabled:opacity-40 disabled:cursor-not-allowed ${
              isHariIni
                ? "border-[var(--forest)] bg-[var(--forest)] text-white shadow-sm"
                : "border-[var(--line)] bg-[var(--white)] text-[var(--walnut)] hover:bg-[var(--cream)]"
            }`}
          >
            Hari Ini
          </button>

          <button
            type="button"
            onClick={() => handleChangeTanggal(kemarinKey)}
            disabled={!kemarinValid}
            aria-pressed={isKemarin}
            className={`min-h-[44px] px-3.5 rounded-lg border text-xs sm:text-sm font-semibold transition disabled:opacity-40 disabled:cursor-not-allowed ${
              isKemarin
                ? "border-[var(--forest)] bg-[var(--forest)] text-white shadow-sm"
                : "border-[var(--line)] bg-[var(--white)] text-[var(--walnut)] hover:bg-[var(--cream)]"
            }`}
          >
            Kemarin
          </button>
        </div>

        <p className="text-sm font-semibold text-[var(--forest-dark)]">
          {ringkasan.labelHari}
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard
          variant="soft"
          label="Omset"
          value={formatRupiah(ringkasan.omset)}
          deltaPercent={
            ringkasan.hariSebelumnya.omset > 0
              ? ringkasan.hariSebelumnya.persenOmset
              : null
          }
          subtext={
            ringkasan.hariSebelumnya.persenOmset !== null &&
            ringkasan.hariSebelumnya.omset > 0
              ? `dari ${formatTanggalSingkat(ringkasan.hariSebelumnya.hariKey)}`
              : undefined
          }
          valueTone="forest"
        />
        <KpiCard
          variant="soft"
          label="Transaksi"
          value={String(ringkasan.jumlahTransaksi)}
          subtext="Pesanan lunas"
          valueTone="forest"
        />
        <KpiCard
          variant="soft"
          label="Rata-rata per Pesanan"
          value={formatRupiah(ringkasan.rataPerPesanan)}
          subtext="Per pesanan"
        />
        <KpiCard
          variant="soft"
          label="Laba Kotor"
          value={formatRupiah(ringkasan.labaKotor)}
          subtext={`HPP ${formatRupiah(ringkasan.hpp)}`}
          valueTone={ringkasan.labaKotor < 0 ? "red" : "forest"}
        />
      </div>

      {ringkasan.pengeluaranTotal > 0 && (
        <div className="border-t border-[var(--line)] pt-4 space-y-2">
          <h3 className="text-[0.6875rem] uppercase tracking-wider font-semibold text-[var(--walnut-soft)]">
            {`Pengeluaran hari ini: ${formatRupiah(ringkasan.pengeluaranTotal)} (${ringkasan.pengeluaranRinci.length} item)`}
          </h3>
          <ul className="divide-y divide-[var(--line)]">
            {ringkasan.pengeluaranRinci.map((item, idx) => (
              <li key={idx} className="flex justify-between gap-3 py-1.5 text-xs sm:text-sm">
                <span className="min-w-0 break-words text-[var(--walnut)]">
                  {item.kategori}
                  {kelompokKategori(item.kategori) === "di_luar_modal"
                    ? " (di luar modal)"
                    : ""}
                  {item.keterangan ? ` — ${item.keterangan}` : ""}
                </span>
                <span className="font-sans tabular-nums text-[var(--red)] shrink-0 whitespace-nowrap">
                  -{formatRupiah(item.nominal)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {ringkasan.jumlahTransaksi > 0 ? (
        <div className="space-y-5">
          <div className="border-t border-[var(--line)] pt-5 grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-3 min-w-0">
              <h3 className="text-[0.6875rem] uppercase tracking-wider font-semibold text-[var(--walnut-soft)]">
                Metode Bayar
              </h3>
              <DonutChart
                ariaLabel={
                  ringkasan.metodeBayar.length > 0
                    ? `Komposisi metode bayar ${ringkasan.labelHari}, terbesar ${
                        ringkasan.metodeBayar.reduce((best, cur) =>
                          cur.total > best.total ? cur : best
                        ).label
                      }`
                    : `Komposisi metode bayar ${ringkasan.labelHari}`
                }
                centerLabel="Total Omset"
                centerValue={formatRupiah(ringkasan.omset)}
                formatValue={formatRupiah}
                data={ringkasan.metodeBayar.map((item) => ({
                  label: item.label,
                  value: item.total,
                  color: warnaMetodeBayar(item.label),
                }))}
              />
            </div>

            <div className="space-y-3 min-w-0">
              <h3 className="text-[0.6875rem] uppercase tracking-wider font-semibold text-[var(--walnut-soft)]">
                Menu Terjual
              </h3>
              <HBarList
                ariaLabel={
                  top5Menu.length > 0
                    ? `Menu terjual ${ringkasan.labelHari}, tertinggi ${top5Menu[0].nama} (${top5Menu[0].qty} terjual)`
                    : `Menu terjual ${ringkasan.labelHari}`
                }
                emptyText="Belum ada data penjualan."
                items={top5Menu.map((m) => ({ label: m.nama, value: m.qty }))}
              />
              {sisaMenu > 0 && (
                <p className="text-xs text-[var(--walnut-soft)]">
                  {`dan ${sisaMenu} menu lain`}
                </p>
              )}
            </div>
          </div>

          {jamRamaiData.items.length > 0 && (
            <div className="border-t border-[var(--line)] pt-5 space-y-3">
              <h3 className="text-[0.6875rem] uppercase tracking-wider font-semibold text-[var(--walnut-soft)]">
                Jam Ramai
              </h3>
              <BarChart
                ariaLabel={
                  jamRamaiData.highlightIndex !== undefined
                    ? `Jam ramai ${ringkasan.labelHari}, paling ramai pukul ${jamRamaiData.items[jamRamaiData.highlightIndex].label}:00`
                    : `Jam ramai ${ringkasan.labelHari}`
                }
                series={[{ name: "Transaksi", color: "var(--forest)" }]}
                highlightIndex={jamRamaiData.highlightIndex}
                highlightColor="var(--rust)"
                integerTicks
                formatValue={(v) => `${v} transaksi`}
                items={jamRamaiData.items}
              />
            </div>
          )}

          <div className="border-t border-[var(--line)] pt-5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[0.6875rem] uppercase tracking-wider font-semibold text-[var(--walnut-soft)]">
                Transaksi
              </h3>
              <span className="text-xs font-sans tabular-nums text-[var(--walnut-soft)]">
                {`${ringkasan.transaksi.length} pesanan lunas`}
              </span>
            </div>
            <ul className="divide-y divide-[var(--line)]">
              {transaksiTampil.map((trx) => (
                <li
                  key={trx.id}
                  className="flex items-center justify-between gap-3 py-2 text-sm"
                >
                  <div className="min-w-0">
                    <div className="font-mono font-semibold text-[var(--forest-dark)]">
                      {trx.kodePesanan}
                    </div>
                    <div className="text-xs text-[var(--walnut-soft)]">
                      {trx.jam} WITA · {trx.metode}
                    </div>
                  </div>
                  <span className="font-sans tabular-nums font-bold text-[var(--walnut)] shrink-0 whitespace-nowrap">
                    {formatRupiah(trx.total)}
                  </span>
                </li>
              ))}
            </ul>
            {sisaTransaksi > 0 && (
              <p className="text-xs text-[var(--walnut-soft)] pt-1">
                {`dan ${sisaTransaksi} transaksi lain`}
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="border-t border-[var(--line)] pt-4 text-sm text-[var(--walnut-soft)]">
          Tidak ada transaksi lunas pada tanggal ini.
          {(ringkasan.jumlahDibatalkan > 0 || ringkasan.jumlahBelumSelesai > 0) &&
            ` (${ringkasan.jumlahDibatalkan} dibatalkan, ${ringkasan.jumlahBelumSelesai} belum selesai)`}
        </div>
      )}

      <p className="border-t border-[var(--line)] pt-3 text-xs text-[var(--walnut-soft)]">
        {`Hanya pesanan lunas yang tidak dibatalkan yang dihitung. Dibatalkan: ${ringkasan.jumlahDibatalkan}. Belum selesai: ${ringkasan.jumlahBelumSelesai}.`}
      </p>
    </SectionCard>
  );
}
