export const ACCENTS = [
  { value: "hijau", label: "Hijau", swatch: "#2F5233", bg: "#F6EFE2" },
  { value: "coklat", label: "Coklat", swatch: "#7A5236", bg: "#EFE0CC" },
  { value: "biru", label: "Biru", swatch: "#2A5C8A", bg: "#E8F0F8" },
  { value: "merah", label: "Merah", swatch: "#9A2F3B", bg: "#FAEBEC" },
  { value: "ungu", label: "Ungu", swatch: "#6A4E8C", bg: "#F1EBF8" },
] as const;

export const FONT_SIZES = [
  { value: "kecil", label: "Kecil", percent: "87.5%" },
  { value: "normal", label: "Normal", percent: "100%" },
  { value: "besar", label: "Besar", percent: "112.5%" },
] as const;

export function applyAccent(value: string) {
  const valid = ACCENTS.some((a) => a.value === value) ? value : "hijau";
  if (typeof document !== "undefined") {
    if (valid === "hijau") {
      document.documentElement.removeAttribute("data-accent");
    } else {
      document.documentElement.setAttribute("data-accent", valid);
    }
  }
  try {
    localStorage.setItem("accent", valid);
  } catch {
    // Abaikan jika penyimpanan lokal tidak tersedia
  }
}

export function applyFontSize(value: string) {
  const matched =
    FONT_SIZES.find((f) => f.value === value) ?? FONT_SIZES[1];
  if (typeof document !== "undefined") {
    document.documentElement.style.fontSize = matched.percent;
  }
  try {
    localStorage.setItem("fontSize", matched.value);
  } catch {
    // Abaikan jika penyimpanan lokal tidak tersedia
  }
}

export function applyMode(mode: "light" | "dark") {
  if (typeof document !== "undefined") {
    document.documentElement.setAttribute("data-theme", mode);
  }
  try {
    localStorage.setItem("theme", mode);
  } catch {
    // Abaikan jika penyimpanan lokal tidak tersedia
  }
}

export function getStoredMode(): "light" | "dark" {
  try {
    return localStorage.getItem("theme") === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function getStoredFontSize(): string {
  try {
    const stored = localStorage.getItem("fontSize");
    return FONT_SIZES.some((f) => f.value === stored) ? stored! : "normal";
  } catch {
    return "normal";
  }
}

export function getStoredAccent(): string {
  try {
    const stored = localStorage.getItem("accent");
    return ACCENTS.some((a) => a.value === stored) ? stored! : "hijau";
  } catch {
    return "hijau";
  }
}
