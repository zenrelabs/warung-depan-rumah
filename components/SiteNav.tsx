"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function SiteNav() {
  const pathname = usePathname();

  if (pathname.startsWith("/admin")) return null;

  return (
    <nav className="hp-site-nav bg-white shadow-md sticky top-0 z-40">
      <div className="hp-site-nav-inner max-w-4xl mx-auto px-4 py-3 flex justify-between items-center">
        <Link href="/" className="hp-site-nav-link font-bold text-lg md:text-xl text-green-800">
          Warung Depan Rumah
        </Link>
        <div className="hp-site-nav-links flex space-x-4 text-sm md:text-base font-medium">
          <Link href="/menu" className="hp-site-nav-link hover:text-green-600">
            Menu
          </Link>
          <Link href="/pesanan-saya" className="hp-site-nav-link hover:text-green-600">
            Pesanan Saya
          </Link>
        </div>
      </div>
    </nav>
  );
}
