"use client";

import { formatRupiah } from "@/lib/ekspor/kesimpulan";

type DiLuarModalItem = {
  kategori: string;
  total: number;
  jumlah: number;
};

type DiLuarModalProps = {
  total: number;
  items: DiLuarModalItem[];
};

export default function DiLuarModal({ total, items }: DiLuarModalProps) {
  if (items.length === 0) {
    return null;
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-[var(--walnut-soft)]">
        Uang keluar yang tidak mengurangi untung bersih. Belanja bahan sudah tercakup di modal barang, dan cicilan pokok utang bukan biaya.
      </p>

      <ul className="divide-y divide-[var(--line)]">
        {items.map((item) => (
          <li
            key={item.kategori}
            className="flex justify-between items-baseline gap-3 py-2 text-sm"
          >
            <div className="min-w-0">
              <p className="min-w-0 break-words font-medium text-[var(--walnut)]">
                {item.kategori}
              </p>
              <p className="text-xs text-[var(--walnut-soft)] font-sans tabular-nums">
                {`${item.jumlah} catatan`}
              </p>
            </div>
            <span className="font-sans tabular-nums font-semibold text-[var(--walnut)] shrink-0 whitespace-nowrap">
              {formatRupiah(item.total)}
            </span>
          </li>
        ))}
      </ul>

      <div className="flex justify-between items-baseline gap-3 pt-2.5 border-t border-[var(--line)] text-sm font-semibold text-[var(--walnut)]">
        <span className="min-w-0 break-words">Total</span>
        <span className="font-sans tabular-nums text-right shrink-0 whitespace-nowrap">
          {formatRupiah(total)}
        </span>
      </div>
    </div>
  );
}
