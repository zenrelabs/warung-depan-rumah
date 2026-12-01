const BATAS_WAKTU_MS = 6000;
const MAKS_SISI_PX = 256;

export async function muatLogoPng(url?: string | null): Promise<string | null> {
  const src = url?.trim();
  if (!src) return null;
  if (typeof window === "undefined" || typeof document === "undefined") {
    return null;
  }

  return new Promise<string | null>((resolve) => {
    let selesai = false;
    const img = new Image();

    const tutup = (hasil: string | null) => {
      if (selesai) return;
      selesai = true;
      window.clearTimeout(timer);
      img.onload = null;
      img.onerror = null;
      resolve(hasil);
    };

    const timer = window.setTimeout(() => {
      tutup(null);
    }, BATAS_WAKTU_MS);

    img.crossOrigin = "anonymous";

    img.onload = () => {
      try {
        const lebarAsli = img.naturalWidth || img.width;
        const tinggiAsli = img.naturalHeight || img.height;
        if (!lebarAsli || !tinggiAsli) {
          tutup(null);
          return;
        }

        const skala = Math.min(1, MAKS_SISI_PX / Math.max(lebarAsli, tinggiAsli));
        const lebar = Math.max(1, Math.round(lebarAsli * skala));
        const tinggi = Math.max(1, Math.round(tinggiAsli * skala));

        const canvas = document.createElement("canvas");
        canvas.width = lebar;
        canvas.height = tinggi;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          tutup(null);
          return;
        }

        ctx.clearRect(0, 0, lebar, tinggi);
        ctx.drawImage(img, 0, 0, lebar, tinggi);

        const dataUrl = canvas.toDataURL("image/png");
        tutup(dataUrl.startsWith("data:image/png") ? dataUrl : null);
      } catch {
        tutup(null);
      }
    };

    img.onerror = () => {
      tutup(null);
    };

    try {
      img.src = src;
    } catch {
      tutup(null);
    }
  });
}
