"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { getMyProfile, getSettings, getJumlahPesananDiproses } from "@/lib/queries";
import { createClient } from "@/lib/supabase/client";
import AdminDrawer from "@/components/AdminDrawer";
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
  const [drawerOpen, setDrawerOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const handleCloseDrawer = useCallback(() => setDrawerOpen(false), []);

  const isLoginPage = pathname === "/admin/login";

  function refreshPendingCount() {
    getJumlahPesananDiproses()
      .then((jumlah) => setPendingOrdersCount(jumlah))
      .catch((err) => console.error("Gagal memuat jumlah pesanan diproses:", err));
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

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(orientation: landscape) and (max-height: 500px)");
    const onChange = (e: MediaQueryListEvent) => {
      if (!e.matches) {
        setDrawerOpen(false);
      }
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/admin/login");
  }

  if (isLoginPage) return <>{children}</>;

  if (loading) {
    return (
      <div className="admin-min-h-screen flex items-center justify-center bg-[var(--cream)] text-[var(--walnut-soft)]">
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

  const activeNavLabel = NAV_ITEMS.find((item) => isActive(item.href))?.label ?? "E-Kasir";

  function renderBrandHeader(compact = false) {
    return (
      <div className={compact ? "space-y-2.5" : "space-y-4"}>
        <div
          className={
            compact
              ? "flex items-center gap-2.5"
              : "pb-5 border-b border-[var(--line)] flex items-center gap-3"
          }
        >
          <div className="w-11 h-11 rounded-full overflow-hidden flex-shrink-0 bg-[var(--forest-tint)] flex items-center justify-center border border-[var(--line)]">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoUrl} alt="Logo toko" className="w-full h-full object-cover" />
            ) : (
              <span className="font-display font-bold text-lg text-[var(--forest-dark)]">W</span>
            )}
          </div>
          <div className="min-w-0">
            <div className="font-display font-semibold text-base text-[var(--forest-dark)] leading-tight">
              E-Kasir
            </div>
            <div className="text-[0.6875rem] tracking-wide text-[var(--walnut-soft)] font-medium">
              Warung Depan Rumah
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`text-[0.6875rem] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full w-fit ${
              storeOpen ? "bg-[var(--green-tint)] text-[var(--green-ok)]" : "bg-[var(--red-tint)] text-[var(--red)]"
            }`}
          >
            {storeOpen ? "● Buka" : "● Tutup"}
          </span>

          <span
            className={`text-[0.6875rem] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full w-fit ${
              isSuper ? "bg-[var(--purple-tint)] text-[var(--purple)]" : "bg-[var(--blue-tint)] text-[var(--blue)]"
            }`}
          >
            {isSuper ? "Super Admin" : isKasir ? "Kasir" : "Admin"}
          </span>
        </div>
      </div>
    );
  }

  function renderMenuList(onItemClick?: () => void) {
    return navItems.map((item) => {
      const active = isActive(item.href);
      const showBadge = item.href === "/admin/orders" && pendingOrdersCount > 0;
      return (
        <Link
          key={item.href}
          href={item.href}
          onClick={onItemClick}
          className={`flex items-center gap-2.5 px-3 py-2.5 min-h-[44px] rounded-lg text-sm font-semibold ${
            active
              ? "bg-[var(--forest)] text-white"
              : "text-[var(--walnut-soft)] hover:bg-[var(--cream-alt)]"
          }`}
        >
          <span className="w-5 text-center">{item.icon}</span>
          <span className="flex-1">{item.label}</span>
          {showBadge && (
            <span
              className={`text-[0.625rem] font-bold rounded-full min-w-[1.125rem] h-[1.125rem] flex items-center justify-center px-1 ${
                active ? "bg-white/30 text-white" : "bg-[var(--rust)] text-white"
              }`}
            >
              {pendingOrdersCount}
            </span>
          )}
        </Link>
      );
    });
  }

  function renderAccountFooter() {
    return (
      <>
        <p className="text-xs text-[var(--walnut-soft)] mb-2">
          Masuk sebagai <br />
          <b className="text-[var(--walnut)]">{profile?.nama}</b>
        </p>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full min-h-[44px] rounded-lg border border-[var(--red)] px-3 py-2 text-xs font-semibold text-[var(--red)] hover:bg-[var(--red-tint)] transition-colors"
        >
          Keluar
        </button>
      </>
    );
  }

  return (
    <div className="admin-min-h-screen flex flex-col md:flex-row bg-[var(--cream)]">
      {/* SIDEBAR - DESKTOP */}
      <aside className="nav-sidebar-tetap w-56 flex-shrink-0 bg-[var(--white)] border-r border-[var(--line)] p-5 flex-col md:sticky md:top-0 admin-h-screen md:self-start md:overflow-y-auto">
        <div className="mb-4">{renderBrandHeader()}</div>

        <nav className="flex flex-col gap-2 flex-1">{renderMenuList()}</nav>

        <div className="border-t border-[var(--line)] pt-3 mt-2 md:pb-16">
          {renderAccountFooter()}
        </div>
      </aside>

      {/* KOLOM UTAMA: BILAH ATAS HP LANDSCAPE + KONTEN */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="nav-topbar-hp sticky top-0 h-12 z-20 bg-[var(--cream)] border-b border-[var(--line)] items-center gap-2 shrink-0">
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Buka menu"
            aria-expanded={drawerOpen}
            className="flex items-center justify-center h-11 w-11 -ml-1.5 rounded-lg text-[var(--walnut)] hover:bg-[var(--cream-alt)] shrink-0"
          >
            <svg
              viewBox="0 0 24 24"
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
          <span className="font-display font-semibold text-base text-[var(--forest-dark)] truncate">
            {activeNavLabel}
          </span>
        </header>

        <main className="admin-main-hp flex-1 min-w-0 pb-20 md:pb-0">{children}</main>
      </div>

      {/* BOTTOM NAV - MOBILE */}
      <nav className="nav-bottom fixed bottom-0 inset-x-0 bg-[var(--white)] border-t border-[var(--line)] justify-around pt-2 px-1 z-30">
        {navItems.map((item) => {
          const active = isActive(item.href);
          const showBadge = item.href === "/admin/orders" && pendingOrdersCount > 0;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[0.625rem] font-semibold px-2 py-1 rounded-lg ${
                active ? "bg-[var(--forest-tint)] text-[var(--forest-dark)]" : "text-[var(--walnut-soft)]"
              }`}
            >
              <span className="relative">
                <span className="text-base leading-none">{item.icon}</span>
                {showBadge && (
                  <span className="absolute -top-1.5 -right-2.5 bg-[var(--rust)] text-white text-[0.5625rem] font-bold rounded-full min-w-[0.9375rem] h-[0.9375rem] flex items-center justify-center px-1 leading-none">
                    {pendingOrdersCount}
                  </span>
                )}
              </span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* DRAWER - HP LANDSCAPE */}
      <AdminDrawer
        open={drawerOpen}
        onClose={handleCloseDrawer}
        returnFocusRef={menuButtonRef}
        header={renderBrandHeader(true)}
        footer={renderAccountFooter()}
      >
        {renderMenuList(handleCloseDrawer)}
      </AdminDrawer>
    </div>
  );
}