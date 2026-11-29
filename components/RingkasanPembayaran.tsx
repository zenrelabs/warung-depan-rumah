"use client";

import { useState } from "react";
import type { Order } from "@/lib/types";

type PaymentGroup = "cash" | "qris" | "transfer" | "lainnya";

type PeriodOption = {
  key: string;
  label: string;
  orders: Order[];
};

type RingkasanPembayaranProps = {
  periods: PeriodOption[];
  title?: string;
};

type GroupStats = {
  total: number;
  count: number;
};

const GROUPS: { key: PaymentGroup; label: string; color: string }[] = [
  { key: "cash", label: "Cash", color: "var(--green-ok)" },
  { key: "qris", label: "QRIS", color: "var(--blue)" },
  { key: "transfer", label: "Transfer", color: "var(--purple)" },
  { key: "lainnya", label: "Lainnya", color: "var(--walnut-soft)" },
];

function formatRupiah(n: number) {
  return "Rp " + Math.round(n || 0).toLocaleString("id-ID");
}

function normalizePaymentMethod(method: string | null): PaymentGroup {
  const m = (method ?? "").toLowerCase().trim();
  if (m.includes("qris")) return "qris";
  if (m.includes("cash") || m.includes("tunai") || m.includes("cod")) return "cash";
  if (m.includes("transfer") || m.includes("tf") || m.includes("bank")) return "transfer";
  return "lainnya";
}

export default function RingkasanPembayaran({
  periods,
  title = "Metode Pembayaran",
}: RingkasanPembayaranProps) {
  const [activeKey, setActiveKey] = useState(periods[0]?.key ?? "");

  const activePeriod = periods.find((p) => p.key === activeKey) ?? periods[0];
  const currentOrders = activePeriod?.orders ?? [];

  const paidOrders = currentOrders.filter(
    (o) => o.paid === true && o.status !== "Dibatalkan"
  );
  const unpaidOrders = currentOrders.filter(
    (o) => o.paid === false && o.status === "Diproses"
  );

  const stats: Record<PaymentGroup, GroupStats> = {
    cash: { total: 0, count: 0 },
    qris: { total: 0, count: 0 },
    transfer: { total: 0, count: 0 },
    lainnya: { total: 0, count: 0 },
  };

  for (const o of paidOrders) {
    const group = normalizePaymentMethod(o.payment_method);
    stats[group].total += Number(o.total) || 0;
    stats[group].count += 1;
  }

  const grandTotal =
    stats.cash.total + stats.qris.total + stats.transfer.total + stats.lainnya.total;

  function calcPercent(value: number) {
    if (grandTotal <= 0) return 0;
    return Math.round((value / grandTotal) * 100);
  }

  const visibleGroups = GROUPS.filter(
    (g) => g.key !== "lainnya" || stats.lainnya.total > 0
  );

  const barAriaLabel =
    grandTotal > 0
      ? GROUPS.filter((g) => stats[g.key].total > 0)
          .map((g) => `${g.label} ${calcPercent(stats[g.key].total)}%`)
          .join(", ")
      : "Proporsi metode pembayaran";

  const unpaidCount = unpaidOrders.length;
  const unpaidTotal = unpaidOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);

  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--white)] p-4 md:p-6 space-y-4">
      <div>
        <h2 className="font-display text-lg font-semibold text-[var(--forest)]">
          {title}
        </h2>
        {periods.length === 1 && activePeriod && (
          <p className="text-xs text-[var(--walnut-soft)] mt-0.5">
            {activePeriod.label}
          </p>
        )}
      </div>

      {periods.length > 1 && (
        <div
          className="grid rounded-xl bg-[var(--cream-alt)] p-1 gap-1"
          style={{ gridTemplateColumns: `repeat(${periods.length}, minmax(0, 1fr))` }}
        >
          {periods.map((p) => {
            const isActive = p.key === activePeriod?.key;
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => setActiveKey(p.key)}
                className={
                  "min-h-[40px] rounded-lg text-sm font-semibold transition " +
                  (isActive
                    ? "bg-[var(--white)] text-[var(--forest-dark)] shadow-sm"
                    : "text-[var(--walnut-soft)]")
                }
              >
                {p.label}
              </button>
            );
          })}
        </div>
      )}

      {paidOrders.length === 0 ? (
        <p className="text-sm text-[var(--walnut-soft)]">
          Belum ada pembayaran pada periode ini.
        </p>
      ) : (
        <>
          <div
            role="img"
            aria-label={barAriaLabel}
            className="flex h-3 w-full overflow-hidden rounded-full bg-[var(--cream-alt)]"
          >
            {grandTotal > 0 &&
              GROUPS.map((g) => {
                const groupTotal = stats[g.key].total;
                if (groupTotal <= 0) return null;
                return (
                  <div
                    key={g.key}
                    style={{
                      width: `${(groupTotal / grandTotal) * 100}%`,
                      backgroundColor: g.color,
                    }}
                  />
                );
              })}
          </div>

          <div className="divide-y divide-[var(--line)]">
            {visibleGroups.map((g) => {
              const item = stats[g.key];
              return (
                <div
                  key={g.key}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: g.color }}
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[var(--walnut)]">
                        {g.label}
                      </div>
                      <div className="text-xs text-[var(--walnut-soft)]">
                        {item.count} transaksi
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono text-sm font-bold text-[var(--walnut)]">
                      {formatRupiah(item.total)}
                    </div>
                    <div className="text-xs text-[var(--walnut-soft)] text-right">
                      {calcPercent(item.total)}%
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-[var(--line)]">
            <span className="text-sm font-bold text-[var(--walnut)]">Total</span>
            <span className="font-mono text-base font-bold text-[var(--forest-dark)]">
              {formatRupiah(grandTotal)}
            </span>
          </div>

          <p className="text-xs text-[var(--walnut-soft)]">
            Hanya pesanan lunas dan tidak dibatalkan.
          </p>
        </>
      )}

      {unpaidCount > 0 && (
        <div className="rounded-lg bg-[var(--amber-tint)] text-[var(--amber)] px-3 py-2 text-xs font-semibold">
          Belum lunas: {unpaidCount} pesanan · {formatRupiah(unpaidTotal)}
        </div>
      )}
    </div>
  );
}
