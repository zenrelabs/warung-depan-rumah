export function bersihkanTeks(s?: string | null): string {
  if (!s) return "";
  return s
    .replace(/[\u2013\u2014\u2015\u2212]/g, "-")
    .replace(/[\u2018\u2019\u201A\u2032]/g, "'")
    .replace(/[\u201C\u201D\u201E\u2033]/g, '"')
    .replace(/\u2026/g, "...")
    .replace(/[\u2022\u2023\u25E6\u2043\u2219\u00B7]/g, " ")
    .replace(/\u00A0/g, " ")
    .replace(/[^\u0020-\u007E\u00A1-\u00FF]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function potongTeks(s: string | null | undefined, maks: number): string {
  const bersih = bersihkanTeks(s);
  if (maks <= 3) return bersih.slice(0, Math.max(0, maks));
  if (bersih.length <= maks) return bersih;
  return `${bersih.slice(0, maks - 3).trimEnd()}...`;
}
