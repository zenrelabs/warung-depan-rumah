import "./globals.css";
import type { Viewport } from "next";
import { Fraunces, Manrope, IBM_Plex_Mono } from "next/font/google";
import SiteNav from "@/components/SiteNav";
import ThemeToggle from "@/components/ThemeToggle";
import AccentSync from "@/components/AccentSync";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

export const metadata = {
  title: "Warung Depan Rumah",
  description: "Kuliner Rumahan, Rasa Profesional",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${fraunces.variable} ${manrope.variable} ${ibmPlexMono.variable}`}
    >
      <body className="bg-[var(--cream)] text-[var(--walnut)] font-sans min-h-screen flex flex-col">
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var d=document.documentElement;var t=localStorage.getItem('theme');if(t==='dark'){d.setAttribute('data-theme','dark');}var a=localStorage.getItem('accent');if(a==='coklat'||a==='biru'||a==='merah'||a==='ungu'){d.setAttribute('data-accent',a);}var f=localStorage.getItem('fontSize');if(f==='kecil'){d.style.fontSize='87.5%';}else if(f==='besar'){d.style.fontSize='112.5%';}}catch(e){}})();`,
          }}
        />
        <AccentSync />
        <ThemeToggle />
        <SiteNav />
        <main className="flex-grow w-full">{children}</main>
      </body>
    </html>
  );
}