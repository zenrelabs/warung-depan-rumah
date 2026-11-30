"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { getMyProfile, getSettings, getOrders } from "@/lib/queries";
import { createClient } from "@/lib/supabase/client";
import type { AdminProfile } from "@/lib/types";

const NAV_ITEMS = [
  { label: "Dashboard", href: "/admin", icon: "📊" },
  { label: "Pesanan Baru", href: "/admin/pos", icon: "🛒" },
  { label: "Pesanan", href: "/admin/orders", icon: "📋" },
  { label: "Menu", href: "/admin/menu", icon: "🍲" },
  { label: "Laporan", href: "/admin/laporan", icon: "📈" },
  { label: "Pengaturan", href: "/admin/pengaturan", icon: "⚙️" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [storeOpen, setStoreOpen] = useState(true);
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);
  const [logoUrl, setLogoUrl] = useState("");

  const isLoginPage = pathname === "/admin/login";

  function refreshPendingCount() {
    getOrders().then((orders) => {
      setPendingOrdersCount(orders.filter((o) => o.status === "Diproses").length);
    });
  }

  useEffect(() => {
    if (isLoginPage) {
      setLoading(false);
      return;
    }
    getMyProfile().then((p) => {
      setProfile(p);
      setLoading(false);
      if (!p) router.push("/admin/login");
    });
    getSettings().then((s) => {
      setStoreOpen((s.StoreOpen ?? "true").toLowerCase() === "true");
      setLogoUrl(s.StoreLogoUrl || "");
    });
    refreshPendingCount();    window.addEventListener("orders-updated", refreshPendingCount);
    return () => window.removeEventListener("orders-updated", refreshPendingCount);
  }, [isLoginPage]);

  const isForbidden =
    (profile?.role === "kasir" &&
      (pathname.startsWith("/admin/laporan") ||
        pathname.startsWith("/admin/absensi") ||
        pathname.startsWith("/admin/kasir") ||
        (pathname.startsWith("/admin/pengaturan") &&
          pathname !== "/admin/pengaturan" &&
          !pathname.startsWith("/admin/pengaturan/akun") &&
          !pathname.startsWith("/admin/pengaturan/tampilan")))) ||
    (profile?.role === "admin" &&
      (pathname.startsWith("/admin/absensi") ||
        pathname.startsWith("/admin/kasir") ||
        pathname.startsWith("/admin/pengaturan/penggajian") ||
        pathname.startsWith("/admin/pengaturan/backup")));

  useEffect(() => {
    if (isForbidden) {
      router.replace("/admin");
    }
  }, [isForbidden, router]);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/admin/login");
  }

  if (isLoginPage) return <>{children}</>;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--cream)] text-[var(--walnut-soft)]">
        Memuat...
      </div>
    );
  }

  if (!profile) return null;
  if (isForbidden) return null;

  const isSuper = profile.role === "super";
  const isKasir = profile.role === "kasir";
  const navItems = NAV_ITEMS.filter((item) => {
    if (isSuper) return true;
    if (isKasir) {
      return ["/admin", "/admin/pos", "/admin/orders", "/admin/menu", "/admin/pengaturan"].includes(item.href);
    }
    return item.href !== "/admin/laporan";
  });

  function isActive(href: string) {
    if (href === "/admin") return pathname === "/admin";
    return pathname === href || pathname.startsWith(href + "/");
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[var(--cream)]">
      {/* SIDEBAR - DESKTOP */}
      <aside className="hidden md:flex w-60 flex-shrink-0 bg-[var(--white)] border-r border-[var(--line)] p-5 flex-col md:sticky md:top-0 md:h-screen md:self-start md:overflow-y-auto">
        <div className="mb-5 pb-5 border-b border-[var(--line)] flex items-center gap-3">
          <div className="w-11 h-11 rounded-full overflow-hidden flex-shrink-0 bg-[var(--forest-tint)] flex items-center justify-center border border-[var(--line)]">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoUrl} alt="Logo toko" className="w-full h-full object-cover" />
            ) : (
              <span className="font-display font-bold text-lg text-[var(--forest-dark)]">W</span>
            )}
          </div>
          <div>
            <div className="font-display font-semibold text-base text-[var(--forest-dark)] leading-tight">
              E-Kasir
            </div>
            <div className="text-[11px] tracking-wide text-[var(--walnut-soft)] font-medium">
              Warung Depan Rumah
            </div>
          </div>
        </div>

        <span
          className={`text-[11px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full w-fit mb-2 ${
            storeOpen ? "bg-[var(--green-tint)] text-[var(--green-ok)]" : "bg-[var(--red-tint)] text-[var(--red)]"
          }`}
        >
          {storeOpen ? "● Buka" : "● Tutup"}
        </span>

        <span
          className={`text-[11px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full w-fit mb-4 ${
            isSuper ? "bg-[var(--purple-tint)] text-[var(--purple)]" : "bg-[var(--blue-tint)] text-[var(--blue)]"
          }`}
        >
          {isSuper ? "Super Admin" : isKasir ? "Kasir" : "Admin"}
        </span>

        <nav className="flex flex-col gap-2 flex-1">
          {navItems.map((item) => {
            const active = isActive(item.href);
            const showBadge = item.href === "/admin/orders" && pendingOrdersCount > 0;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold ${
                  active
                    ? "bg-[var(--forest)] text-white"
                    : "text-[var(--walnut-soft)] hover:bg-[var(--cream-alt)]"
                }`}
              >
                <span className="w-5 text-center">{item.icon}</span>
                <span className="flex-1">{item.label}</span>
                {showBadge && (
                  <span
                    className={`text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 ${
                      active ? "bg-white/30 text-white" : "bg-[var(--rust)] text-white"
                    }`}
                  >
                    {pendingOrdersCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[var(--line)] pt-3 mt-2 md:pb-16">
          <p className="text-xs text-[var(--walnut-soft)] mb-2">
            Masuk sebagai <br />
            <b className="text-[var(--walnut)]">{profile.nama}</b>
          </p>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full rounded-lg border border-[var(--red)] px-3 py-1.5 text-xs font-semibold text-[var(--red)] hover:bg-[var(--red-tint)] transition-colors"
          >
            Keluar
          </button>
        </div>
      </aside>

      {/* KONTEN */}
      <main className="flex-1 min-w-0 pb-20 md:pb-0 overflow-y-auto">{children}</main>

      {/* BOTTOM NAV - MOBILE */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-[var(--white)] border-t border-[var(--line)] flex justify-around py-2 px-1 z-30">
        {navItems.map((item) => {
          const active = isActive(item.href);
          const showBadge = item.href === "/admin/orders" && pendingOrdersCount > 0;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 text-[10px] font-semibold px-2 py-1 rounded-lg ${
                active ? "bg-[var(--forest-tint)] text-[var(--forest-dark)]" : "text-[var(--walnut-soft)]"
              }`}
            >
              <span className="relative">
                <span className="text-base leading-none">{item.icon}</span>
                {showBadge && (
                  <span className="absolute -top-1.5 -right-2.5 bg-[var(--rust)] text-white text-[9px] font-bold rounded-full min-w-[15px] h-[15px] flex items-center justify-center px-1 leading-none">
                    {pendingOrdersCount}
                  </span>
                )}
              </span>
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}