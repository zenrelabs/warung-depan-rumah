"use client";

import { formatRupiah } from "@/lib/ekspor/kesimpulan";
import { kelompokKategori } from "@/lib/kategori";
import { formatTanggalJamWita, formatTanggalWita, toWita } from "@/lib/laporan";
import type { Expense } from "@/lib/types";

type DaftarPengeluaranProps = {
  items: Expense[];
  namaPengguna: Record<string, string>;
  onUbah: (item: Expense) => void;
  onHapus: (item: Expense) => void;
  emptyText?: string;
  dilipat?: boolean;
};

function labelPencatat(
  userId: string | null | undefined,
  namaPengguna: Record<string, string>
): string {
  if (!userId) return "(pencatat tidak tercatat)";
  const nama = namaPengguna[userId]?.trim();
  return nama ? nama : "pengguna lain";
}

export default function DaftarPengeluaran({
  items,
  namaPengguna,
  onUbah,
  onHapus,
  emptyText = "Belum ada pengeluaran bulan ini.",
  dilipat = false,
}: DaftarPengeluaranProps) {
  if (items.length === 0) {
    return <p className="text-xs text-[var(--walnut-soft)]">{emptyText}</p>;
  }

  const daftar = (
    <ul className="divide-y divide-[var(--line)]">
      {items.map((e) => {
        const teksDicatat = e.created_at
          ? (() => {
              const bedaHari =
                toWita(e.tanggal).hariKey !== toWita(e.created_at).hariKey;
              const prefixTanggal = bedaHari
                ? `Tanggal ${formatTanggalWita(e.tanggal)}. `
                : "";
              return `${prefixTanggal}Dicatat ${formatTanggalJamWita(e.created_at)} WITA oleh ${labelPencatat(e.created_by, namaPengguna)}`;
            })()
          : `Tanggal ${formatTanggalWita(e.tanggal)}. Dicatat oleh ${labelPencatat(e.created_by, namaPengguna)}`;

        return (
          <li key={e.id} className="py-3 space-y-2">
            <div className="flex justify-between items-baseline gap-3 text-sm">
              <span className="min-w-0 break-words font-medium text-[var(--walnut)]">
                {e.kategori}
                {kelompokKategori(e.kategori) === "di_luar_modal" && (
                  <span className="ml-1.5 inline-flex items-center rounded-full bg-[var(--cream-alt)] text-[var(--walnut-soft)] px-2 py-0.5 text-[0.6875rem] font-semibold align-middle">
                    Di luar modal
                  </span>
                )}
                {e.keterangan ? ` - ${e.keterangan}` : ""}
              </span>
              <span className="text-[var(--red)] font-sans tabular-nums shrink-0 whitespace-nowrap">
                -{formatRupiah(e.nominal)}
              </span>
            </div>

            <div className="space-y-0.5 text-xs text-[var(--walnut-soft)] font-sans tabular-nums">
              <p className="min-w-0 break-words">{teksDicatat}</p>
              {e.updated_at && (
                <p className="min-w-0 break-words">
                  {`Diedit ${formatTanggalJamWita(e.updated_at)} WITA oleh ${labelPencatat(e.updated_by, namaPengguna)}`}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => onUbah(e)}
                className="min-h-[2.75rem] px-3.5 py-2 rounded-lg border border-[var(--line)] bg-[var(--cream)] text-xs font-semibold text-[var(--forest)] hover:bg-[var(--cream-alt)]"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => onHapus(e)}
                className="min-h-[2.75rem] px-3.5 py-2 rounded-lg border border-[var(--red)] bg-[var(--white)] text-xs font-semibold text-[var(--red)] hover:bg-[var(--red-tint)]"
              >
                Hapus
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );

  if (!dilipat) {
    return daftar;
  }

  return (
    <details className="min-w-0 border-t border-[var(--line)] pt-2 [&[open]_.lipat-panah]:rotate-180">
      <summary className="flex min-h-[2.75rem] cursor-pointer list-none items-center justify-between gap-3 rounded-lg py-2 font-sans tabular-nums text-sm font-semibold text-[var(--forest)] marker:content-none [&::-webkit-details-marker]:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--forest)]">
        <span className="min-w-0 break-words">
          {`Lihat semua catatan (${items.length} catatan)`}
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="none"
          className="lipat-panah h-5 w-5 shrink-0 text-[var(--walnut-soft)] transition-transform duration-200 motion-reduce:transition-none"
        >
          <path
            d="M5.5 7.75L10 12.25L14.5 7.75"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </summary>
      <div className="pt-1">{daftar}</div>
    </details>
  );
}
