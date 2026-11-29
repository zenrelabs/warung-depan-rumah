"use client";

type MenuThumbProps = {
  kategori: string | null;
  foto: string | null;
  nama: string;
  className?: string;
  iconSize?: number;
};

export default function MenuThumb({
  kategori,
  foto,
  nama,
  className = "",
  iconSize = 28,
}: MenuThumbProps) {
  const cat = (kategori ?? "").toLowerCase().trim();

  function renderIcon() {
    if (cat.includes("roti")) {
      return (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M8 9.5c2-1 6-1 8 0" />
          <path d="M7.5 12.5c3-1 6-1 9 0" />
          <path d="M8.5 15.5c2-.8 5-.8 7 0" />
        </>
      );
    }

    if (cat.includes("camilan") || cat.includes("snack")) {
      return (
        <>
          <path d="M5 10l2 10h10l2-10" />
          <path d="M5 10c2.5 2 11.5 2 14 0" />
          <path d="M8 10V5" />
          <path d="M11 10.5V4" />
          <path d="M14 10.5V5" />
          <path d="M16.5 10V6" />
        </>
      );
    }

    if (cat.includes("teh")) {
      return (
        <>
          <path d="M7 7h10l-1.2 13a1 1 0 0 1-1 .9H9.2a1 1 0 0 1-1-.9L7 7z" />
          <path d="M6 7h12" />
          <path d="M13 7l2.5-4.5H18" />
          <path d="M9.5 12h2v2h-2z" />
          <path d="M12.5 14.5h2v2h-2z" />
        </>
      );
    }

    if (cat.includes("susu")) {
      return (
        <>
          <path d="M9 3h6" />
          <path d="M10 3v3l-2.5 3.5A2 2 0 0 0 7 10.7V19a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-8.3a2 2 0 0 0-.5-1.2L14 6V3" />
          <path d="M7 13h10" />
        </>
      );
    }

    if (cat.includes("healthy") || cat.includes("salad") || cat.includes("sayur")) {
      return (
        <>
          <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z" />
          <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
        </>
      );
    }

    return (
      <>
        <path d="M6 3v6a2.5 2.5 0 0 0 5 0V3" />
        <path d="M8.5 3v18" />
        <path d="M16 3v18" />
        <path d="M16 3c2.5 1 3 5 2.5 9H16" />
      </>
    );
  }

  return (
    <div className={`w-full h-full ${className}`.trim()}>
      {foto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={foto} alt={nama} className="w-full h-full object-cover" />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-[var(--forest-tint)] text-[var(--forest)]">
          <svg
            width={iconSize}
            height={iconSize}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {renderIcon()}
          </svg>
        </div>
      )}
    </div>
  );
}
