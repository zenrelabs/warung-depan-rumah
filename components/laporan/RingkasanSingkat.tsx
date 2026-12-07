"use client";

import { formatRupiah } from "@/lib/ekspor/kesimpulan";
import type { StatusKeuangan } from "@/lib/ringkasan";

type RingkasanSingkatProps = {
  periodeLabel: string;
  omset: number;
  hpp: number;
  biaya: number;
  labaBersih: number;
  jumlahTransaksi: number;
  modalBelumLengkap: boolean;
  diLuarModal?: number;
};

export default function RingkasanSingkat({
  periodeLabel,
  omset,
  hpp,
  biaya,
  labaBersih,
  jumlahTransaksi,
  modalBelumLengkap,
  diLuarModal,
}: RingkasanSingkatProps) {
  const isKosong = jumlahTransaksi === 0 && biaya === 0;

  const status: StatusKeuangan =
    labaBersih > 0 ? "UNTUNG" : labaBersih < 0 ? "RUGI" : "IMPAS";

  const statusLabel =
    status === "UNTUNG" ? "Untung" : status === "RUGI" ? "Rugi" : "Impas";

  const warnaLaba =
    status === "UNTUNG"
      ? "text-[var(--forest)]"
      : status === "RUGI"
        ? "text-[var(--red)]"
        : "text-[var(--walnut)]";

  const lencanaStatusClass = modalBelumLengkap
    ? "border border-[var(--amber)] bg-[var(--amber-tint)] text-[var(--amber)]"
    : status === "UNTUNG"
      ? "bg-[var(--green-tint)] text-[var(--green-ok)]"
      : status === "RUGI"
        ? "bg-[var(--red-tint)] text-[var(--red)]"
        : "bg-[var(--cream-alt)] text-[var(--walnut)]";

  const perSeratusRibu =
    omset > 0
      ? Math.round(Math.abs((labaBersih / omset) * 100000) / 100) * 100
      : 0;

  let kalimat: string | null = null;
  if (omset > 0) {
    if (status === "UNTUNG") {
      kalimat = `Dari tiap Rp100.000 uang masuk, untungnya sekitar ${formatRupiah(perSeratusRibu)}.`;
    } else if (status === "RUGI") {
      kalimat = `Periode ini rugi. Dari tiap Rp100.000 uang masuk, ruginya sekitar ${formatRupiah(perSeratusRibu)}.`;
    } else {
      kalimat = "Uang masuk pas menutup modal dan biaya.";
    }
  }

  return (
    <div
      role="group"
      aria-label={`Ringkasan Singkat ${periodeLabel}`}
      className="min-w-0 rounded-2xl border border-[var(--line)] bg-[var(--white)] shadow-sm p-4 md:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="font-display text-base font-semibold text-[var(--forest)]">
          Ringkasan Singkat
        </h2>
        <span className="inline-flex items-center rounded-full bg-[var(--cream-alt)] text-[var(--walnut-soft)] px-2 py-0.5 text-[0.6875rem] font-semibold uppercase tracking-wide shrink-0">
          {periodeLabel}
        </span>
      </div>

      {isKosong ? (
        <p className="text-sm text-[var(--walnut-soft)]">
          Belum ada transaksi pada periode ini.
        </p>
      ) : (
        <div className="space-y-3">
          <div className="space-y-2 text-sm text-[var(--walnut)]">
            <div className="flex justify-between items-baseline gap-3">
              <span className="min-w-0 break-words">Uang masuk</span>
              <span className="font-sans tabular-nums text-right shrink-0 whitespace-nowrap">
                {formatRupiah(omset)}
              </span>
            </div>
            <div className="flex justify-between items-baseline gap-3">
              <span className="min-w-0 break-words text-[var(--walnut-soft)]">
                Dikurangi modal barang
              </span>
              <span className="font-sans tabular-nums text-right shrink-0 whitespace-nowrap text-[var(--walnut-soft)]">
                {hpp > 0 ? `-${formatRupiah(hpp)}` : formatRupiah(hpp)}
              </span>
            </div>
            <div className="flex justify-between items-baseline gap-3">
              <span className="min-w-0 break-words text-[var(--walnut-soft)]">
                Dikurangi biaya operasional
              </span>
              <span className="font-sans tabular-nums text-right shrink-0 whitespace-nowrap text-[var(--walnut-soft)]">
                {biaya > 0 ? `-${formatRupiah(biaya)}` : formatRupiah(biaya)}
              </span>
            </div>
          </div>

          {modalBelumLengkap && (
            <div className="rounded-xl border border-[var(--amber)] bg-[var(--amber-tint)] px-3 py-2.5 text-xs sm:text-sm text-[var(--amber)]">
              Ada produk yang harga modalnya belum diisi, jadi untung ini perkiraan dan bisa lebih kecil.
            </div>
          )}

          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 pt-3 border-t border-[var(--line)]">
            <span className="min-w-0 break-words text-sm font-semibold text-[var(--walnut)]">
              {modalBelumLengkap ? "Untung bersih (perkiraan)" : "Untung bersih"}
            </span>
            <span
              className={`ml-auto font-sans tabular-nums text-xl md:text-2xl font-bold text-right shrink-0 whitespace-nowrap ${warnaLaba}`}
            >
              {formatRupiah(labaBersih)}
            </span>
          </div>

          {diLuarModal !== undefined && diLuarModal > 0 && (
            <p className="font-sans tabular-nums text-xs text-[var(--walnut-soft)] min-w-0 break-words">
              {`Di luar modal bulan ini: ${formatRupiah(diLuarModal)} (belanja bahan dan cicilan pokok utang). Tidak mengurangi untung karena modal barang sudah mencakup bahan.`}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <span
              className={`inline-flex items-center rounded-full px-3.5 py-1 text-sm font-bold tracking-wide shrink-0 ${lencanaStatusClass}`}
            >
              {statusLabel}
            </span>
            {kalimat && (
              <p className="font-sans tabular-nums text-sm text-[var(--walnut-soft)] min-w-0 break-words">
                {kalimat}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
