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

type CartLine = { id: number; qty: number };

export default function AdminPosPage() {
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("Semua");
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

  const categories = ["Semua", ...Array.from(new Set(menu.map((m) => m.kategori).filter(Boolean)))] as string[];

  const visibleMenu = category === "Semua" ? menu : menu.filter((m) => m.kategori === category);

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

  return (
    <div className="pb-24 lg:pb-0">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold text-[var(--forest-dark)] tracking-tight mb-2">Pesanan Baru</h1>
        <p className="text-sm text-[var(--walnut-soft)]">Pilih menu untuk pelanggan yang sedang memesan</p>
      </div>

      {successMsg && (
        <div className="mb-5 text-sm text-[var(--green-ok)] bg-[var(--green-tint)] border border-[var(--green-ok)]/30 rounded-lg px-4 py-2.5 font-semibold">
          {successMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-5 items-start">
        <div>
          <div className="flex gap-2 flex-wrap mb-4">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={
                  "px-4 py-2 rounded-full text-xs font-bold border " +
                  (category === c
                    ? "bg-[var(--forest)] border-[var(--forest)] text-white"
                    : "bg-[var(--white)] border-[var(--line)] text-[var(--walnut-soft)]")
                }
              >
                {c}
              </button>
            ))}
          </div>

          {loading ? (
            <p className="text-sm text-[var(--walnut-soft)]">Memuat menu...</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {visibleMenu.map((m) => {
                const inCart = cart.find((c) => c.id === m.id);
                const soldout = m.status === "habis";
                return (
                  <div
                    key={m.id}
                    className={"bg-[var(--white)] rounded-2xl shadow overflow-hidden flex flex-col " + (soldout ? "opacity-45" : "")}
                  >
                    <div className="h-24 bg-[var(--rust-tint)] flex items-center justify-center text-3xl relative overflow-hidden">
                      {m.foto ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={m.foto} alt={m.nama} className="w-full h-full object-cover" />
                      ) : (
                        CAT_ICON[m.kategori || ""] || "🍽"
                      )}
                      {soldout && (
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                          <span className="bg-[var(--red)] text-white text-[10px] font-bold px-2.5 py-1 rounded-full">
                            Habis
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="p-3 flex flex-col gap-1.5 flex-1">
                      <span className="text-[10px] uppercase font-bold text-[var(--rust)]">{m.kategori}</span>
                      <div className="font-display text-sm font-semibold text-[var(--walnut)] leading-tight">{m.nama}</div>
                      <div className="mt-auto flex items-center justify-between pt-1">
                        <span className="font-mono text-sm font-semibold text-[var(--forest-dark)]">{rupiah(m.harga)}</span>
                        {soldout ? (
                          <button disabled className="w-8 h-8 rounded-full bg-[var(--line)] text-[var(--walnut-soft)]">
                            +
                          </button>
                        ) : inCart ? (
                          <div className="flex items-center gap-2 bg-[var(--forest-tint)] rounded-full px-1.5 py-1">
                            <button
                              onClick={() => changeQty(m.id, -1)}
                              className="w-6 h-6 rounded-full bg-[var(--forest)] text-white text-sm"
                            >
                              −
                            </button>
                            <span className="font-mono text-sm font-semibold w-4 text-center">{inCart.qty}</span>
                            <button
                              onClick={() => changeQty(m.id, 1)}
                              className="w-6 h-6 rounded-full bg-[var(--forest)] text-white text-sm"
                            >
                              +
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => changeQty(m.id, 1)}
                            className="w-8 h-8 rounded-full bg-[var(--rust)] text-white text-lg leading-none"
                          >
                            +
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-[var(--white)] rounded-2xl shadow p-5 sticky top-0 hidden lg:block">
          <h3 className="font-display text-base font-semibold text-[var(--forest-dark)] mb-3">Pesanan Saat Ini</h3>

          {cartLines.length === 0 ? (
            <p className="text-sm text-[var(--walnut-soft)] mb-4">Belum ada item dipilih.</p>
          ) : (
            <div className="mb-4">
              {cartLines.map((c) => (
                <div key={c.id} className="flex justify-between text-sm py-1.5 border-b border-dotted border-[var(--line)]">
                  <span>
                    {c.m.nama} ×{c.qty}
                  </span>
                  <span className="font-mono">{rupiah(c.m.harga * c.qty)}</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-between items-center font-bold text-sm mb-4 pt-1">
            <span>Total</span>
            <span className="font-mono text-[var(--rust)]">{rupiah(total)}</span>
          </div>

          <div className="mb-3">
            <label className="block text-xs font-bold text-[var(--walnut-soft)] mb-1">Nama Pelanggan (opsional)</label>
            <input
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Contoh: Bu Rina"
              className="w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm"
            />
          </div>
          <div className="mb-3">
            <label className="block text-xs font-bold text-[var(--walnut-soft)] mb-1">No. WA (opsional)</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm"
            />
          </div>

          <label className="block text-xs font-bold text-[var(--walnut-soft)] mb-1.5">Metode Pembayaran</label>
          <div className="flex gap-2 flex-wrap mb-3">
            {["Cash", "Transfer Bank", "QRIS"].map((p) => (
              <button
                key={p}
                onClick={() => setPayment(p)}
                className={
                  "px-3 py-1.5 rounded-full text-xs font-bold border " +
                  (payment === p
                    ? "bg-[var(--forest)] border-[var(--forest)] text-white"
                    : "bg-[var(--white)] border-[var(--line)] text-[var(--walnut-soft)]")
                }
              >
                {p}
              </button>
            ))}
          </div>

          <button
            onClick={handleSubmit}
            disabled={submitting || !cartLines.length}
            className="w-full bg-[var(--rust)] text-white font-semibold text-sm rounded-lg py-2.5 disabled:opacity-50"
          >
            {submitting ? "Memproses..." : "Buat Pesanan"}
          </button>
          {cartLines.length > 0 && (
            <button
              onClick={() => setCart([])}
              className="w-full mt-2 border border-[var(--line)] text-[var(--walnut-soft)] font-semibold text-sm rounded-lg py-2.5"
            >
              Kosongkan
            </button>
          )}
        </div>
      </div>

      {cartLines.length > 0 && !showCart && (
        <button
          type="button"
          onClick={() => setShowCart(true)}
          className="fixed inset-x-3 bottom-[76px] md:bottom-4 z-40 lg:hidden flex items-center justify-between gap-3 rounded-2xl bg-[var(--rust)] text-white px-4 py-3 shadow-lg"
        >
          <span className="flex items-center gap-2 text-sm">
            <span>{itemCount} item</span>
            <span className="font-mono font-bold">{rupiah(total)}</span>
          </span>
          <span className="font-semibold text-sm">Lihat Pesanan</span>
        </button>
      )}

      <dialog
        ref={dialogRef}
        onClose={() => setShowCart(false)}
        className="p-0 border-0 bg-[var(--white)] text-[var(--walnut)] backdrop:bg-black/40 w-full h-full max-w-none max-h-none m-0 rounded-none lg:hidden"
      >
        <div className="flex flex-col h-full">
          <div className="flex-shrink-0 flex items-center justify-between px-4 py-3 border-b border-[var(--line)]">
            <h3 className="font-display text-base font-semibold text-[var(--forest-dark)]">
              Pesanan Saat Ini
            </h3>
            <button
              type="button"
              onClick={() => setShowCart(false)}
              className="text-sm font-semibold text-[var(--walnut-soft)] min-h-[40px] px-2"
            >
              Tutup
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-3">
            <div>
              {cartLines.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-3 py-3 border-b border-dotted border-[var(--line)]"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--walnut)] leading-tight">
                      {c.m.nama}
                    </p>
                    <p className="text-xs text-[var(--walnut-soft)] font-mono mt-0.5">
                      {rupiah(c.m.harga)}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => changeQty(c.id, -1)}
                        className="w-9 h-9 rounded-full bg-[var(--forest)] text-white text-base flex items-center justify-center"
                      >
                        −
                      </button>
                      <span className="font-mono text-sm font-semibold w-6 text-center">
                        {c.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => changeQty(c.id, 1)}
                        className="w-9 h-9 rounded-full bg-[var(--forest)] text-white text-base flex items-center justify-center"
                      >
                        +
                      </button>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[var(--walnut)]">
                      {rupiah(c.m.harga * c.qty)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-[var(--walnut-soft)] mb-1">
                  Nama Pelanggan (opsional)
                </label>
                <input
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Contoh: Bu Rina"
                  className="w-full rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2 text-base"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[var(--walnut-soft)] mb-1">
                  No. WA (opsional)
                </label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2 text-base"
                />
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-bold text-[var(--walnut-soft)] mb-1.5">
                Metode Pembayaran
              </label>
              <div className="flex gap-2 flex-wrap">
                {["Cash", "Transfer Bank", "QRIS"].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPayment(p)}
                    className={
                      "px-3 py-1.5 rounded-full text-xs font-bold border min-h-[40px] " +
                      (payment === p
                        ? "bg-[var(--forest)] border-[var(--forest)] text-white"
                        : "bg-[var(--white)] border-[var(--line)] text-[var(--walnut-soft)]")
                    }
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex-shrink-0 border-t border-[var(--line)] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <div className="flex justify-between items-center font-bold text-sm mb-3">
              <span>Total</span>
              <span className="font-mono font-bold text-[var(--rust)]">{rupiah(total)}</span>
            </div>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting || !cartLines.length}
              className="w-full bg-[var(--rust)] text-white font-semibold text-sm rounded-lg min-h-[48px] disabled:opacity-50"
            >
              {submitting ? "Memproses..." : "Buat Pesanan"}
            </button>
            <button
              type="button"
              onClick={() => setCart([])}
              className="w-full mt-2 border border-[var(--line)] text-[var(--walnut-soft)] font-semibold text-sm rounded-lg min-h-[44px]"
            >
              Kosongkan
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}