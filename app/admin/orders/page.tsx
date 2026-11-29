"use client";

import { useEffect, useRef, useState } from "react";
import { getOrders, updateOrderStatus, deleteOrder } from "@/lib/queries";
import type { Order } from "@/lib/types";

function rupiah(n: number) {
  return "Rp" + Math.round(n || 0).toLocaleString("id-ID");
}

function fmtDate(d: string) {
  const dt = new Date(d);
  return (
    dt.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      timeZone: "Asia/Makassar",
    }) +
    ", " +
    dt.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Makassar",
    })
  );
}

function toWitaDateKey(d: string | Date) {
  return new Date(d).toLocaleDateString("en-CA", {
    timeZone: "Asia/Makassar",
  });
}

function badgeClass(status: Order["status"]) {
  if (status === "Diproses") return "bg-[var(--blue-tint)] text-[var(--blue)]";
  if (status === "Selesai") return "bg-[var(--green-tint)] text-[var(--green-ok)]";
  return "bg-[var(--red-tint)] text-[var(--red)]";
}

type PeriodFilter = "hari_ini" | "7_hari" | "bulan_ini" | "semua";
type StatusFilter = "Semua" | Order["status"];

const STATUS_OPTIONS: StatusFilter[] = ["Semua", "Diproses", "Selesai", "Dibatalkan"];
const PERIOD_OPTIONS: { value: PeriodFilter; label: string }[] = [
  { value: "hari_ini", label: "Hari ini" },
  { value: "7_hari", label: "7 hari" },
  { value: "bulan_ini", label: "Bulan ini" },
  { value: "semua", label: "Semua" },
];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [detailOrder, setDetailOrder] = useState<Order | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("Semua");
  const [period, setPeriod] = useState<PeriodFilter>("semua");
  const [limit, setLimit] = useState(20);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  async function load() {
    setLoading(true);
    try {
      const data = await getOrders();
      setOrders(data);
      setDetailOrder((prev) => (prev ? data.find((o) => o.id === prev.id) ?? null : null));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (detailOrder && !dialog.open) {
      dialog.showModal();
    } else if (!detailOrder && dialog.open) {
      dialog.close();
    }
  }, [detailOrder]);

  async function handleStatusChange(id: number, status: Order["status"]) {
    setUpdatingId(id);
    try {
      await updateOrderStatus(id, status);
      await load();
      window.dispatchEvent(new Event("orders-updated"));
    } catch (err) {
      alert("Gagal update status: " + (err as Error).message);
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleDelete(id: number) {
    if (!confirm("Yakin ingin menghapus pesanan ini? Tindakan ini tidak bisa dibatalkan.")) return;
    try {
      await deleteOrder(id);
      setDetailOrder((prev) => (prev?.id === id ? null : prev));
      await load();
      window.dispatchEvent(new Event("orders-updated"));
    } catch (err) {
      alert("Gagal menghapus pesanan: " + (err as Error).message);
    }
  }

  function openDetail(order: Order) {
    setDetailOrder(order);
  }

  function resetFilters() {
    setSearch("");
    setStatusFilter("Semua");
    setPeriod("semua");
    setLimit(20);
  }

  const todayKey = toWitaDateKey(new Date());
  const [todayY, todayM, todayD] = todayKey.split("-").map(Number);
  const sevenDaysAgoKey = new Date(Date.UTC(todayY, todayM - 1, todayD - 6))
    .toISOString()
    .slice(0, 10);
  const currentMonthPrefix = todayKey.slice(0, 7);
  const q = search.trim().toLowerCase();

  const baseFiltered = orders.filter((o) => {
    if (period !== "semua") {
      const orderKey = toWitaDateKey(o.created_at);
      if (period === "hari_ini" && orderKey !== todayKey) return false;
      if (period === "7_hari" && (orderKey < sevenDaysAgoKey || orderKey > todayKey)) return false;
      if (period === "bulan_ini" && !orderKey.startsWith(currentMonthPrefix)) return false;
    }

    if (q) {
      const matchCode = o.kode_pesanan.toLowerCase().includes(q);
      const matchName = o.customer_name.toLowerCase().includes(q);
      const matchPhone = (o.phone || "").toLowerCase().includes(q);
      const matchItems = o.items.some((it) => it.name.toLowerCase().includes(q));
      if (!matchCode && !matchName && !matchPhone && !matchItems) return false;
    }

    return true;
  });

  const statusCounts: Record<StatusFilter, number> = {
    Semua: baseFiltered.length,
    Diproses: baseFiltered.filter((o) => o.status === "Diproses").length,
    Selesai: baseFiltered.filter((o) => o.status === "Selesai").length,
    Dibatalkan: baseFiltered.filter((o) => o.status === "Dibatalkan").length,
  };

  const filtered =
    statusFilter === "Semua"
      ? baseFiltered
      : baseFiltered.filter((o) => o.status === statusFilter);

  const visibleOrders = filtered.slice(0, limit);
  const remaining = filtered.length - visibleOrders.length;

  return (
    <div className="p-4 md:p-6">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-[var(--forest-dark)] tracking-tight">
            Pesanan
          </h1>
          <p className="text-sm text-[var(--walnut-soft)] mt-0.5">
            {loading ? "Memuat pesanan..." : `${filtered.length} pesanan`}
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          aria-label="Muat ulang"
          className="min-w-[40px] min-h-[40px] flex items-center justify-center border border-[var(--line)] bg-[var(--white)] text-[var(--walnut)] rounded-lg"
        >
          <svg
            width={18}
            height={18}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="shrink-0"
          >
            <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
            <path d="M21 3v5h-5" />
          </svg>
        </button>
      </div>

      <div className="sticky top-0 z-20 -mx-4 px-4 md:-mx-6 md:px-6 py-3 bg-[var(--cream)] border-b border-[var(--line)]">
        <div className="relative">
          <svg
            width={18}
            height={18}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--walnut-soft)] shrink-0"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setLimit(20);
            }}
            placeholder="Cari kode, nama, nomor, atau menu..."
            aria-label="Cari pesanan"
            className="w-full rounded-xl border border-[var(--line)] bg-[var(--white)] pl-10 pr-3 py-2.5 text-base md:text-sm"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pt-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {STATUS_OPTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setStatusFilter(s);
                setLimit(20);
              }}
              className={
                "shrink-0 rounded-full px-4 min-h-[40px] text-sm font-semibold border " +
                (statusFilter === s
                  ? "bg-[var(--forest)] border-[var(--forest)] text-white"
                  : "bg-[var(--white)] border-[var(--line)] text-[var(--walnut-soft)]")
              }
            >
              {s} ({statusCounts[s]})
            </button>
          ))}
        </div>

        <div className="flex gap-2 overflow-x-auto pt-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {PERIOD_OPTIONS.map((p) => (
            <button
              key={p.value}
              type="button"
              onClick={() => {
                setPeriod(p.value);
                setLimit(20);
              }}
              className={
                "shrink-0 rounded-full px-4 min-h-[40px] text-sm font-semibold border " +
                (period === p.value
                  ? "bg-[var(--forest)] border-[var(--forest)] text-white"
                  : "bg-[var(--white)] border-[var(--line)] text-[var(--walnut-soft)]")
              }
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="rounded-xl bg-[var(--cream-alt)] animate-pulse h-28"
            />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <p className="mt-6 text-sm text-[var(--walnut-soft)]">Belum ada pesanan.</p>
      ) : filtered.length === 0 ? (
        <div className="mt-8 flex flex-col items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--white)] px-4 py-12 text-center">
          <svg
            width={20}
            height={20}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="mb-2 text-[var(--walnut-soft)] shrink-0"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <p className="text-sm font-semibold text-[var(--walnut)] mb-3">
            Tidak ada pesanan yang cocok
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="min-h-[44px] px-4 rounded-lg border border-[var(--line)] bg-[var(--white)] text-sm font-semibold text-[var(--walnut)]"
          >
            Reset filter
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4 xl:hidden">
            {visibleOrders.map((o) => {
              const itemsText = o.items.map((it) => `${it.name} ×${it.qty}`).join(", ");
              return (
                <div
                  key={o.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => openDetail(o)}
                  onKeyDown={(e) => {
                    if (e.target !== e.currentTarget) return;
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      openDetail(o);
                    }
                  }}
                  className="rounded-xl border border-[var(--line)] bg-[var(--white)] p-4 text-left cursor-pointer flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-bold text-[var(--rust)]">
                      {o.kode_pesanan}
                    </span>
                    <span
                      className={
                        "text-xs font-bold px-2.5 py-1 rounded-full shrink-0 " +
                        badgeClass(o.status)
                      }
                    >
                      {o.status}
                    </span>
                  </div>

                  <div className="text-xs text-[var(--walnut-soft)]">
                    {fmtDate(o.created_at)}
                  </div>

                  <div className="text-sm font-semibold text-[var(--walnut)]">
                    {o.customer_name}
                  </div>

                  <div className="text-xs text-[var(--walnut-soft)] line-clamp-2">
                    {itemsText}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 mt-auto">
                    <span className="font-mono text-base font-bold text-[var(--forest-dark)]">
                      {rupiah(o.total)}
                    </span>
                    <div className="flex items-center gap-1.5 text-xs text-[var(--walnut-soft)]">
                      <span>{o.payment_method || "-"}</span>
                      <span
                        className={
                          "text-[10px] font-bold px-2 py-0.5 rounded-full " +
                          (o.paid
                            ? "bg-[var(--green-tint)] text-[var(--green-ok)]"
                            : "bg-[var(--red-tint)] text-[var(--red)]")
                        }
                      >
                        {o.paid ? "Lunas" : "Belum Lunas"}
                      </span>
                    </div>
                  </div>

                  {o.status === "Diproses" && (
                    <div className="flex gap-2 pt-2 border-t border-[var(--line)]">
                      <button
                        type="button"
                        disabled={updatingId === o.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStatusChange(o.id, "Selesai");
                        }}
                        className="flex-1 min-h-[44px] rounded-lg bg-[var(--forest)] text-white text-sm font-semibold disabled:opacity-50"
                      >
                        Selesai
                      </button>
                      <button
                        type="button"
                        disabled={updatingId === o.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!confirm("Batalkan pesanan ini? Stok akan dikembalikan.")) return;
                          handleStatusChange(o.id, "Dibatalkan");
                        }}
                        className="flex-1 min-h-[44px] rounded-lg border border-[var(--red)] text-[var(--red)] text-sm font-semibold disabled:opacity-50"
                      >
                        Batalkan
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="hidden xl:block rounded-xl border border-[var(--line)] bg-[var(--white)] overflow-hidden mt-4">
            <table className="w-full table-fixed text-sm">
              <colgroup>
                <col style={{ width: "110px" }} />
                <col style={{ width: "120px" }} />
                <col style={{ width: "150px" }} />
                <col />
                <col style={{ width: "100px" }} />
                <col style={{ width: "140px" }} />
                <col style={{ width: "100px" }} />
                <col style={{ width: "130px" }} />
              </colgroup>
              <thead>
                <tr className="text-left text-xs uppercase text-[var(--walnut-soft)] border-b border-[var(--line)] bg-[var(--cream-alt)]">
                  <th className="p-3 font-mono">Kode</th>
                  <th className="p-3">Waktu</th>
                  <th className="p-3">Pelanggan</th>
                  <th className="p-3">Item</th>
                  <th className="p-3">Total</th>
                  <th className="p-3">Bayar</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {visibleOrders.map((o) => {
                  const itemsText = o.items.map((it) => `${it.name} ×${it.qty}`).join(", ");
                  const dateText = fmtDate(o.created_at);
                  const payText = o.payment_method || "-";
                  return (
                    <tr
                      key={o.id}
                      onClick={() => openDetail(o)}
                      className="border-b border-[var(--line)] last:border-0 cursor-pointer hover:bg-[var(--cream)]"
                    >
                      <td
                        className="p-3 font-mono font-bold text-[var(--rust)] truncate"
                        title={o.kode_pesanan}
                      >
                        {o.kode_pesanan}
                      </td>
                      <td
                        className="p-3 text-xs text-[var(--walnut-soft)] truncate"
                        title={dateText}
                      >
                        {dateText}
                      </td>
                      <td className="p-3 font-semibold truncate" title={o.customer_name}>
                        {o.customer_name}
                      </td>
                      <td
                        className="p-3 text-xs text-[var(--walnut-soft)] truncate"
                        title={itemsText}
                      >
                        {itemsText}
                      </td>
                      <td
                        className="p-3 font-mono font-semibold truncate"
                        title={rupiah(o.total)}
                      >
                        {rupiah(o.total)}
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="truncate text-xs" title={payText}>
                            {payText}
                          </span>
                          <span
                            className={
                              "shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full " +
                              (o.paid
                                ? "bg-[var(--green-tint)] text-[var(--green-ok)]"
                                : "bg-[var(--red-tint)] text-[var(--red)]")
                            }
                          >
                            {o.paid ? "Lunas" : "Belum Lunas"}
                          </span>
                        </div>
                      </td>
                      <td className="p-3">
                        <span
                          className={
                            "inline-block text-xs font-bold px-2.5 py-1 rounded-full " +
                            badgeClass(o.status)
                          }
                        >
                          {o.status}
                        </span>
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openDetail(o);
                            }}
                            className="min-h-[40px] px-2 rounded-lg border border-[var(--line)] text-xs font-semibold text-[var(--walnut)]"
                          >
                            Detail
                          </button>
                          {o.status === "Diproses" && (
                            <button
                              type="button"
                              disabled={updatingId === o.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleStatusChange(o.id, "Selesai");
                              }}
                              className="min-h-[40px] px-2 rounded-lg bg-[var(--forest)] text-white text-xs font-semibold disabled:opacity-50"
                            >
                              Selesai
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {remaining > 0 && (
            <button
              type="button"
              onClick={() => setLimit((prev) => prev + 20)}
              className="mt-4 border border-[var(--line)] bg-[var(--white)] text-[var(--walnut)] rounded-lg min-h-[44px] w-full text-sm font-semibold"
            >
              Tampilkan lebih banyak ({remaining} lagi)
            </button>
          )}
        </>
      )}

      <dialog
        ref={dialogRef}
        onClose={() => setDetailOrder(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setDetailOrder(null);
        }}
        className="p-0 border-0 bg-[var(--white)] text-[var(--walnut)] backdrop:bg-black/40 w-full h-full max-w-none max-h-none m-0 rounded-none md:m-auto md:h-auto md:max-h-[90vh] md:max-w-md md:rounded-2xl"
      >
        {detailOrder && (
          <div className="flex flex-col h-full md:h-auto md:max-h-[90vh]">
            <div className="px-4 py-3 border-b border-[var(--line)] flex-shrink-0 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <h3 className="font-mono text-base font-bold text-[var(--forest-dark)] truncate">
                  {detailOrder.kode_pesanan}
                </h3>
                <span
                  className={
                    "text-xs font-bold px-2.5 py-1 rounded-full shrink-0 " +
                    badgeClass(detailOrder.status)
                  }
                >
                  {detailOrder.status}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDetailOrder(null)}
                className="min-h-[40px] px-3 text-sm font-semibold text-[var(--walnut-soft)]"
              >
                Tutup
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="rounded-xl bg-[var(--cream)] p-3.5 space-y-2 text-sm">
                <div className="flex justify-between gap-3">
                  <span className="text-[var(--walnut-soft)]">Waktu</span>
                  <span className="text-right font-medium">{fmtDate(detailOrder.created_at)}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[var(--walnut-soft)]">Pelanggan</span>
                  <span className="text-right font-semibold">{detailOrder.customer_name}</span>
                </div>
                {detailOrder.phone && (
                  <div className="flex justify-between gap-3">
                    <span className="text-[var(--walnut-soft)]">Telepon</span>
                    <span className="text-right font-mono">{detailOrder.phone}</span>
                  </div>
                )}
                {detailOrder.note && (
                  <div className="flex justify-between gap-3">
                    <span className="text-[var(--walnut-soft)]">Catatan</span>
                    <span className="text-right">{detailOrder.note}</span>
                  </div>
                )}
                <div className="flex justify-between gap-3">
                  <span className="text-[var(--walnut-soft)]">Metode bayar</span>
                  <span className="text-right">{detailOrder.payment_method || "-"}</span>
                </div>
                <div className="flex justify-between items-center gap-3">
                  <span className="text-[var(--walnut-soft)]">Pembayaran</span>
                  <span
                    className={
                      "text-xs font-bold px-2.5 py-0.5 rounded-full " +
                      (detailOrder.paid
                        ? "bg-[var(--green-tint)] text-[var(--green-ok)]"
                        : "bg-[var(--red-tint)] text-[var(--red)]")
                    }
                  >
                    {detailOrder.paid ? "Lunas" : "Belum Lunas"}
                  </span>
                </div>
              </div>

              <div className="border-t border-b border-[var(--line)] divide-y divide-[var(--line)]">
                {detailOrder.items.map((it, i) => (
                  <div key={i} className="flex justify-between items-start gap-3 py-2.5 text-sm">
                    <span>
                      {it.qty} × {it.name}
                    </span>
                    <span className="font-mono shrink-0">{rupiah(it.price * it.qty)}</span>
                  </div>
                ))}
              </div>

              <div className="flex justify-between items-center">
                <span className="text-sm font-bold text-[var(--walnut)]">Total</span>
                <span className="font-mono text-lg font-bold text-[var(--forest-dark)]">
                  {rupiah(detailOrder.total)}
                </span>
              </div>

              {detailOrder.bukti_bayar && (
                <div>
                  <a
                    href={detailOrder.bukti_bayar}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center min-h-[40px] text-sm text-[var(--rust)] underline font-semibold"
                  >
                    Lihat bukti pembayaran
                  </a>
                </div>
              )}

              <div>
                <div className="text-xs font-bold text-[var(--walnut-soft)] mb-1.5">
                  Ubah status
                </div>
                <div className="grid grid-cols-3 rounded-xl bg-[var(--cream-alt)] p-1 gap-1">
                  {(["Diproses", "Selesai", "Dibatalkan"] as Order["status"][]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      disabled={updatingId === detailOrder.id}
                      onClick={() => {
                        if (detailOrder.status === s) return;
                        if (
                          s === "Dibatalkan" &&
                          !confirm("Batalkan pesanan ini? Stok akan dikembalikan.")
                        ) {
                          return;
                        }
                        handleStatusChange(detailOrder.id, s);
                      }}
                      className={
                        "min-h-[44px] rounded-lg text-sm transition disabled:opacity-50 " +
                        (detailOrder.status === s
                          ? "bg-[var(--white)] text-[var(--forest-dark)] shadow-sm font-bold"
                          : "text-[var(--walnut-soft)] font-semibold")
                      }
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex-shrink-0 border-t border-[var(--line)] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center justify-between gap-3">
              {detailOrder.status !== "Selesai" ? (
                <button
                  type="button"
                  onClick={() => handleDelete(detailOrder.id)}
                  className="min-h-[44px] px-2 text-sm font-semibold text-[var(--red)]"
                >
                  Hapus pesanan
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => setDetailOrder(null)}
                className="min-h-[44px] px-4 rounded-lg border border-[var(--line)] text-sm font-semibold text-[var(--walnut)]"
              >
                Tutup
              </button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
