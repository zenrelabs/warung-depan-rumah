"use client";

import { useEffect, useRef, useState } from "react";
import { getMenu, createOrder } from "@/lib/queries";
import type { MenuItem } from "@/lib/types";

const CAT_ICON: Record<string, string> = {
  "Roti Maryam": "🫓",
  Camilan: "🍟",
  "Es Teh": "🥤",
  "Es Susu": "🥛",
  "Healthy Food": "🥗",
};

function rupiah(n: number) {
  return "Rp" + Math.round(n || 0).toLocaleString("id-ID");
}

function MinusIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M5 12h14" />
    </svg>
  );
}

function PlusIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </svg>
  );
}

type CartLine = { id: number; qty: number };

export default function AdminPosPage() {
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("Semua");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [payment, setPayment] = useState("Cash");
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [showCart, setShowCart] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    getMenu()
      .then(setMenu)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (showCart && !dialog.open) {
      dialog.showModal();
    } else if (!showCart && dialog.open) {
      dialog.close();
    }
  }, [showCart]);

  useEffect(() => {
    if (!successMsg) return;
    const timer = setTimeout(() => setSuccessMsg(""), 5000);
    return () => clearTimeout(timer);
  }, [successMsg]);

  const categories = ["Semua", ...Array.from(new Set(menu.map((m) => m.kategori).filter(Boolean)))] as string[];

  const searchTerm = search.trim().toLowerCase();
  const visibleMenu = menu.filter((m) => {
    const matchCategory = category === "Semua" || m.kategori === category;
    const matchSearch = !searchTerm || m.nama.toLowerCase().includes(searchTerm);
    return matchCategory && matchSearch;
  });

  function findMenu(id: number) {
    return menu.find((m) => m.id === id);
  }

  function changeQty(id: number, delta: number) {
    setCart((prev) => {
      const existing = prev.find((c) => c.id === id);
      if (existing) {
        const newQty = existing.qty + delta;
        if (newQty <= 0) return prev.filter((c) => c.id !== id);
        return prev.map((c) => (c.id === id ? { ...c, qty: newQty } : c));
      }
      if (delta > 0) return [...prev, { id, qty: 1 }];
      return prev;
    });
  }

  const cartLines = cart
    .map((c) => ({ ...c, m: findMenu(c.id) }))
    .filter((c) => c.m) as { id: number; qty: number; m: MenuItem }[];

  const itemCount = cartLines.reduce((s, c) => s + c.qty, 0);
  const total = cartLines.reduce((s, c) => s + c.m.harga * c.qty, 0);

  useEffect(() => {
    if (cartLines.length === 0 && showCart) {
      setShowCart(false);
    }
  }, [cartLines.length, showCart]);

  async function handleSubmit() {
    if (!cartLines.length) {
      alert("Pilih minimal 1 menu dulu");
      return;
    }
    setSubmitting(true);
    setSuccessMsg("");
    try {
      const order = await createOrder({
        customerName: customerName.trim() || "Pelanggan",
        phone: phone.trim(),
        items: cartLines.map((c) => ({ id: c.m.id, name: c.m.nama, qty: c.qty, price: c.m.harga })),
        payment,
      });
      window.dispatchEvent(new Event("orders-updated"));
      setSuccessMsg(`Pesanan ${order.kode_pesanan} berhasil dibuat`);
      setShowCart(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
      setCart([]);
      setCustomerName("");
      setPhone("");
      getMenu().then(setMenu);
    } catch (err) {
      alert("Gagal membuat pesanan: " + (err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  function renderCart() {
    return (
      <>
        <div className="hp-pos-cart-items flex-1 min-h-0 overflow-y-auto">
          {cartLines.length === 0 ? (
            <div className="h-full min-h-[180px] flex flex-col items-center justify-center text-center text-[var(--walnut-soft)] py-8">
              <svg
                width="44"
                height="44"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="mb-3 opacity-40"
              >
                <circle cx="8" cy="21" r="1" />
                <circle cx="19" cy="21" r="1" />
                <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
              </svg>
              <p className="text-sm font-semibold text-[var(--walnut)]">Keranjang masih kosong</p>
              <p className="text-xs mt-1">Ketuk menu untuk menambah</p>
            </div>
          ) : (
            <div>
              {cartLines.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-3 py-3 border-b border-[var(--line)]"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[var(--walnut)] leading-snug">
                      {c.m.nama}
                    </p>
                    <p className="text-xs text-[var(--walnut-soft)] font-mono mt-0.5">
                      {rupiah(c.m.harga)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => changeQty(c.id, -1)}
                        aria-label={`Kurangi ${c.m.nama}`}
                        className="w-8 h-8 rounded-full bg-[var(--forest-tint)] text-[var(--forest-dark)] flex items-center justify-center"
                      >
                        <MinusIcon size={14} />
                      </button>
                      <span className="font-mono text-sm font-semibold w-6 text-center">
                        {c.qty}
                      </span>
                      <button
                        type="button"
                        disabled={c.m.stok !== null && c.qty >= c.m.stok}
                        onClick={() => changeQty(c.id, 1)}
                        aria-label={`Tambah ${c.m.nama}`}
                        className="w-8 h-8 rounded-full bg-[var(--forest-tint)] text-[var(--forest-dark)] flex items-center justify-center disabled:opacity-40"
                      >
                        <PlusIcon size={14} />
                      </button>
                    </div>
                    <span className="font-mono text-sm font-semibold text-[var(--walnut)] min-w-[72px] text-right">
                      {rupiah(c.m.harga * c.qty)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <details className="group border-t border-[var(--line)] pt-2">
          <summary className="flex items-center justify-between cursor-pointer list-none text-sm font-semibold text-[var(--walnut)] min-h-[36px] [&::-webkit-details-marker]:hidden">
            <span>Data pelanggan (opsional)</span>
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="text-[var(--walnut-soft)] transition-transform group-open:rotate-180"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </summary>
          <div className="space-y-3 pt-2 pb-1">
            <div>
              <label className="block text-xs font-bold text-[var(--walnut-soft)] mb-1">
                Nama Pelanggan (opsional)
              </label>
              <input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Contoh: Bu Rina"
                className="w-full rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2.5 text-base md:text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[var(--walnut-soft)] mb-1">
                No. WA (opsional)
              </label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2.5 text-base md:text-sm"
              />
            </div>
          </div>
        </details>

        <div>
          <label className="block text-xs font-bold text-[var(--walnut-soft)] mb-1.5">
            Metode Pembayaran
          </label>
          <div className="grid grid-cols-3 rounded-xl bg-[var(--cream-alt)] p-1 gap-1">
            {["Cash", "Transfer Bank", "QRIS"].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPayment(p)}
                className={
                  "min-h-[44px] rounded-lg text-sm font-semibold transition " +
                  (payment === p
                    ? "bg-[var(--white)] text-[var(--forest-dark)] shadow-sm"
                    : "text-[var(--walnut-soft)]")
                }
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </>
    );
  }

  return (
    <div className="hp-pos-page p-4 md:p-6 pb-24 lg:pb-6">
      <div className="hp-pos-title mb-4 md:mb-6">
        <h1 className="font-display text-2xl md:text-3xl font-bold text-[var(--forest-dark)] tracking-tight">
          Pesanan Baru
        </h1>
        <p className="hidden sm:block text-sm text-[var(--walnut-soft)] mt-1">
          Pilih menu untuk pelanggan yang sedang memesan
        </p>
      </div>

      {successMsg && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-[var(--green-ok)]/30 bg-[var(--green-tint)] text-[var(--green-ok)] px-4 py-3 text-sm font-semibold">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="shrink-0"
          >
            <path d="M20 6 9 17l-5-5" />
          </svg>
          <span>{successMsg}</span>
        </div>
      )}

      <div className="hp-pos-grid grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-x-6 gap-y-0 items-start">
        <div className="hp-pos-menu-col contents">
          <div className="hp-pos-toolbar hp-scroll-away lg:col-span-2 sticky top-[var(--admin-topbar-h)] z-10 -mx-4 px-4 md:-mx-6 md:px-6 py-3 bg-[var(--cream)] border-b border-[var(--line)]">
            <div className="hp-pos-search relative">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--walnut-soft)]"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari menu..."
                aria-label="Cari menu"
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--white)] pl-10 pr-3 py-2.5 text-base md:text-sm"
              />
            </div>

            <div className="hp-pos-cats flex gap-2 overflow-x-auto pt-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {categories.map((c) => {
                const count = c === "Semua" ? menu.length : menu.filter((m) => m.kategori === c).length;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCategory(c)}
                    className={
                      "shrink-0 rounded-full px-4 min-h-[40px] text-sm font-semibold border " +
                      (category === c
                        ? "bg-[var(--forest)] border-[var(--forest)] text-white"
                        : "bg-[var(--white)] border-[var(--line)] text-[var(--walnut-soft)]")
                    }
                  >
                    {c} <span className="text-xs opacity-80">({count})</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="hp-pos-menu-cards mt-4">
            {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="h-[200px] rounded-xl bg-[var(--cream-alt)] animate-pulse"
                />
              ))}
            </div>
          ) : visibleMenu.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center text-[var(--walnut-soft)]">
              <svg
                width="44"
                height="44"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="mb-3 opacity-40"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <p className="text-sm font-semibold">Menu tidak ditemukan</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-4">
              {visibleMenu.map((m) => {
                const inCart = cart.find((c) => c.id === m.id);
                const soldout = m.status === "habis";
                return (
                  <div
                    key={m.id}
                    role="button"
                    tabIndex={soldout ? -1 : 0}
                    onClick={() => {
                      if (!soldout) changeQty(m.id, 1);
                    }}
                    onKeyDown={(e) => {
                      if (soldout || e.target !== e.currentTarget) return;
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        changeQty(m.id, 1);
                      }
                    }}
                    className={
                      "relative flex flex-col overflow-hidden rounded-xl border bg-[var(--white)] text-left transition active:scale-[0.98] " +
                      (inCart
                        ? "border-[var(--forest)] ring-2 ring-[var(--forest)]/30 "
                        : "border-[var(--line)] ") +
                      (soldout ? "opacity-60 cursor-not-allowed" : "cursor-pointer")
                    }
                  >
                    <div className="aspect-[4/3] w-full relative overflow-hidden">
                      <div className="w-full h-full bg-[var(--rust-tint)] flex items-center justify-center text-3xl">
                        {m.foto ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={m.foto} alt={m.nama} className="w-full h-full object-cover" />
                        ) : (
                          CAT_ICON[m.kategori || ""] || "🍽"
                        )}
                      </div>
                      {inCart && (
                        <span className="absolute top-2 right-2 min-w-[26px] h-[26px] px-1.5 rounded-full bg-[var(--rust)] text-white text-xs font-bold flex items-center justify-center font-mono">
                          {inCart.qty}
                        </span>
                      )}
                      {m.stok !== null && m.stok > 0 && m.stok <= 5 && (
                        <span className="absolute bottom-2 left-2 rounded-full bg-[var(--amber-tint)] text-[var(--amber)] text-[10px] font-bold px-2 py-0.5">
                          Sisa {m.stok}
                        </span>
                      )}
                      {soldout && (
                        <div className="absolute inset-0 bg-[var(--white)]/70 flex items-center justify-center">
                          <span className="bg-[var(--red-tint)] text-[var(--red)] text-xs font-bold px-3 py-1 rounded-full">
                            Habis
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="p-3 flex flex-col gap-2 flex-1 min-w-0">
                      <span className="text-[10px] uppercase tracking-wide font-semibold text-[var(--walnut-soft)]">
                        {m.kategori}
                      </span>
                      <div className="text-sm font-semibold text-[var(--walnut)] leading-snug line-clamp-2">
                        {m.nama}
                      </div>
                      <div className="mt-auto flex flex-col gap-2">
                        <span className="font-mono text-sm font-bold text-[var(--forest-dark)] truncate">
                          {rupiah(m.harga)}
                        </span>
                        {!soldout &&
                          (inCart ? (
                            <div className="flex w-full items-center justify-between rounded-full bg-[var(--forest-tint)] p-0.5">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  changeQty(m.id, -1);
                                }}
                                aria-label={`Kurangi ${m.nama}`}
                                className="w-7 h-7 rounded-full bg-[var(--forest)] text-white flex items-center justify-center"
                              >
                                <MinusIcon size={14} />
                              </button>
                              <span className="font-mono text-sm font-semibold text-center min-w-[1.5rem]">
                                {inCart.qty}
                              </span>
                              <button
                                type="button"
                                disabled={m.stok !== null && inCart.qty >= m.stok}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  changeQty(m.id, 1);
                                }}
                                aria-label={`Tambah ${m.nama}`}
                                className="w-7 h-7 rounded-full bg-[var(--forest)] text-white flex items-center justify-center disabled:opacity-40"
                              >
                                <PlusIcon size={14} />
                              </button>
                            </div>
                          ) : (
                            <div className="flex justify-end">
                              <span
                                aria-hidden="true"
                                className="w-8 h-8 rounded-full bg-[var(--rust)] text-white flex items-center justify-center shrink-0"
                              >
                                <PlusIcon size={16} />
                              </span>
                            </div>
                          ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          </div>
        </div>

        <div className="hp-pos-cart-col hidden lg:flex lg:mt-4 flex-col sticky top-[calc(var(--admin-topbar-h)+112px)] hp-pos-cart-desktop-h rounded-xl border border-[var(--line)] bg-[var(--white)]">
          <div className="hp-pos-cart-scroll flex-1 min-h-0 flex flex-col">
            <div className="hp-pos-cart-header px-5 py-4 border-b border-[var(--line)] flex items-center justify-between flex-shrink-0">
              <h3 className="font-display text-base font-semibold text-[var(--forest-dark)] flex items-center gap-2">
                <span>Pesanan Saat Ini</span>
                {itemCount > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-full bg-[var(--forest-tint)] text-[var(--forest-dark)] font-mono text-xs font-bold">
                    {itemCount}
                  </span>
                )}
              </h3>
              {cartLines.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCart([])}
                  className="text-sm font-semibold text-[var(--red)] min-h-[36px] px-2"
                >
                  Kosongkan
                </button>
              )}
            </div>

            <div className="hp-pos-cart-body flex-1 min-h-0 flex flex-col px-5 py-3 gap-3">
              {renderCart()}
            </div>
          </div>

          <div className="hp-pos-cart-footer px-5 py-4 border-t border-[var(--line)]">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-semibold text-[var(--walnut-soft)]">Total</span>
              <span className="font-mono text-xl font-bold text-[var(--forest-dark)]">
                {rupiah(total)}
              </span>
            </div>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting || !cartLines.length}
              className="w-full min-h-[48px] rounded-xl bg-[var(--rust)] text-white font-semibold text-sm disabled:opacity-50"
            >
              {submitting
                ? "Memproses..."
                : cartLines.length > 0
                  ? `Buat Pesanan · ${rupiah(total)}`
                  : "Buat Pesanan"}
            </button>
          </div>
        </div>
      </div>

      {cartLines.length > 0 && !showCart && (
        <button
          type="button"
          onClick={() => setShowCart(true)}
          className="hp-pos-hide-landscape fixed inset-x-3 bottom-[76px] md:bottom-4 z-40 lg:hidden flex items-center justify-between gap-3 rounded-2xl bg-[var(--forest)] text-white px-4 py-3.5 shadow-lg"
        >
          <span className="relative inline-flex items-center">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="8" cy="21" r="1" />
              <circle cx="19" cy="21" r="1" />
              <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
            </svg>
            <span className="ml-2 min-w-[22px] h-[22px] px-1.5 rounded-full bg-[var(--rust)] text-white font-mono text-xs font-bold inline-flex items-center justify-center">
              {itemCount}
            </span>
          </span>
          <span className="flex items-center gap-3 text-sm">
            <span className="font-semibold">Lihat Pesanan</span>
            <span className="font-mono font-bold">{rupiah(total)}</span>
          </span>
        </button>
      )}

      <dialog
        ref={dialogRef}
        onClose={() => setShowCart(false)}
        className="hp-modal-penuh hp-pos-hide-landscape p-0 border-0 bg-[var(--white)] text-[var(--walnut)] backdrop:bg-black/40 w-full h-full max-w-none max-h-none m-0 rounded-none lg:hidden"
      >
        <div className="hp-modal-inner flex flex-col h-full">
          <div className="hp-modal-header flex-shrink-0 flex items-center justify-between px-4 py-3 border-b border-[var(--line)]">
            <h3 className="font-display text-base font-semibold text-[var(--forest-dark)] flex items-center gap-2">
              <span>Pesanan Saat Ini</span>
              {itemCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-full bg-[var(--forest-tint)] text-[var(--forest-dark)] font-mono text-xs font-bold">
                  {itemCount}
                </span>
              )}
            </h3>
            <div className="flex items-center gap-2">
              {cartLines.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCart([])}
                  className="text-sm font-semibold text-[var(--red)] min-h-[44px] px-2"
                >
                  Kosongkan
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowCart(false)}
                className="text-sm font-semibold text-[var(--walnut-soft)] min-h-[44px] px-2"
              >
                Tutup
              </button>
            </div>
          </div>

          <div className="hp-modal-body flex-1 min-h-0 flex flex-col px-4 py-3 gap-3">
            {renderCart()}
          </div>

          <div className="hp-modal-footer flex-shrink-0 border-t border-[var(--line)] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <div className="flex justify-between items-center mb-3">
              <span className="text-sm font-semibold text-[var(--walnut-soft)]">Total</span>
              <span className="font-mono text-xl font-bold text-[var(--forest-dark)]">
                {rupiah(total)}
              </span>
            </div>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting || !cartLines.length}
              className="w-full bg-[var(--rust)] text-white font-semibold text-sm rounded-xl min-h-[48px] disabled:opacity-50"
            >
              {submitting
                ? "Memproses..."
                : cartLines.length > 0
                  ? `Buat Pesanan · ${rupiah(total)}`
                  : "Buat Pesanan"}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
