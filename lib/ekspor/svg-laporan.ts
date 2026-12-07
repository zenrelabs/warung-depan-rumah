import type { RingkasanBulanan, StatusKeuangan } from "@/lib/ringkasan";
import { formatRupiah, type KesimpulanBulanan } from "@/lib/ekspor/kesimpulan";
import {
  PALET_TEMA,
  warnaMetodeBayarHex,
  type PaletLengkap,
} from "@/lib/ekspor/palet";
import { bersihkanTeks, potongTeks } from "@/lib/ekspor/teks";
import type { InfoToko } from "@/lib/ekspor/xlsx-laporan";

export type BuatSvgLaporanOpsi = {
  r: RingkasanBulanan;
  toko: InfoToko;
  logoDataUrl: string | null;
  palet: PaletLengkap;
  kesimpulan: KesimpulanBulanan;
  ringkas: string;
  dibuat: string;
};

export function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function teksAman(s?: string | null): string {
  return escapeXml(bersihkanTeks(s));
}

export function bungkusTeks(
  teks: string,
  maksKarakter: number,
  maksBaris: number
): string[] {
  const bersih = bersihkanTeks(teks);
  if (!bersih || maksBaris <= 0 || maksKarakter <= 0) return [];

  const kataList = bersih.split(" ");
  const baris: string[] = [];
  let aktif = "";

  for (let i = 0; i < kataList.length; i++) {
    let kata = kataList[i];
    if (kata.length > maksKarakter) {
      kata = potongTeks(kata, maksKarakter);
    }

    const kandidat = aktif ? `${aktif} ${kata}` : kata;
    if (kandidat.length <= maksKarakter) {
      aktif = kandidat;
    } else {
      if (baris.length + 1 >= maksBaris) {
        const sisa = [aktif, ...kataList.slice(i)].filter(Boolean).join(" ");
        baris.push(potongTeks(sisa, maksKarakter));
        aktif = "";
        break;
      }
      if (aktif) baris.push(aktif);
      aktif = kata;
    }
  }

  if (aktif) {
    if (baris.length < maksBaris) {
      baris.push(aktif);
    } else if (baris.length > 0) {
      const idx = baris.length - 1;
      baris[idx] = potongTeks(`${baris[idx]} ${aktif}`, maksKarakter);
    }
  }

  return baris.slice(0, maksBaris);
}

function formatAngkaId(nilai: number): string {
  const bulat = Math.round(Number.isFinite(nilai) ? nilai : 0);
  return bulat.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function formatPersen(nilai: number): string {
  const aman = Number.isFinite(nilai) ? nilai : 0;
  return `${aman.toFixed(1).replace(".", ",")}%`;
}

function formatSumbuSingkat(nilai: number): string {
  if (!Number.isFinite(nilai) || nilai === 0) return "0";
  const sign = nilai < 0 ? "-" : "";
  const abs = Math.abs(nilai);
  if (abs >= 1_000_000) {
    const jt = abs / 1_000_000;
    const str =
      jt >= 10
        ? Math.round(jt).toString()
        : jt.toFixed(1).replace(".0", "").replace(".", ",");
    return `${sign}${str}jt`;
  }
  if (abs >= 1_000) {
    const k = abs / 1_000;
    const str =
      k >= 10
        ? Math.round(k).toString()
        : k.toFixed(1).replace(".0", "").replace(".", ",");
    return `${sign}${str}k`;
  }
  return `${sign}${Math.round(abs)}`;
}

function warnaStatus(status: StatusKeuangan, palet: PaletLengkap) {
  if (status === "UNTUNG") {
    return { utama: palet.hijauNaik, latar: palet.hijauLatar };
  }
  if (status === "RUGI") {
    return { utama: palet.merahTurun, latar: palet.merahLatar };
  }
  return { utama: palet.peringatanTeks, latar: palet.peringatanLatar };
}

function ukuranAngkaHero(teks: string): number {
  const n = teks.length;
  if (n <= 13) return 58;
  if (n <= 16) return 48;
  if (n <= 20) return 40;
  return 34;
}

function ukuranAngkaKartu(teks: string): number {
  const n = teks.length;
  if (n <= 11) return 30;
  if (n <= 14) return 25;
  if (n <= 17) return 21;
  return 18;
}

function bangunGrafikHarian(r: RingkasanBulanan, palet: PaletLengkap): string {
  if (r.jumlahTransaksi === 0 || r.omsetHarian.length === 0) {
    return `<text x="540" y="800" text-anchor="middle" font-size="20" fill="${palet.teksLembut}">Belum ada transaksi</text>`;
  }

  const padLeft = 148;
  const plotRight = 984;
  const plotW = plotRight - padLeft;
  const plotTop = 708;
  const plotBottom = 860;
  const plotH = plotBottom - plotTop;

  const rawMax = Math.max(0, ...r.omsetHarian.map((d) => (Number.isFinite(d.omset) ? d.omset : 0)));
  const yMax = rawMax > 0 ? rawMax * 1.12 : 100;

  const parts: string[] = [];

  for (const frac of [1, 0.5, 0]) {
    const val = yMax * frac;
    const y = plotTop + (1 - frac) * plotH;
    parts.push(
      `<line x1="${padLeft}" y1="${y.toFixed(1)}" x2="${plotRight}" y2="${y.toFixed(1)}" stroke="${frac === 0 ? palet.teksLembut : palet.garis}" stroke-width="${frac === 0 ? 1.5 : 1}" />`
    );
    parts.push(
      `<text x="${padLeft - 10}" y="${(y + 5).toFixed(1)}" text-anchor="end" font-size="14" fill="${palet.teksLembut}">${escapeXml(formatSumbuSingkat(val))}</text>`
    );
  }

  const n = r.omsetHarian.length;
  const slotW = plotW / n;
  const barW = Math.max(8, Math.min(20, slotW * 0.65));

  r.omsetHarian.forEach((item, idx) => {
    const cx = padLeft + idx * slotW + slotW / 2;
    const val = Number.isFinite(item.omset) ? Math.max(0, item.omset) : 0;
    const h = yMax > 0 ? (val / yMax) * plotH : 0;
    const isBest = r.hariTerbaik?.tanggal === item.tanggal && val > 0;
    const fill = isBest ? palet.aksen : palet.tint;

    if (h > 1) {
      const x = cx - barW / 2;
      const y = plotBottom - h;
      parts.push(
        `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="${fill}" />`
      );
    }

    if (isBest) {
      const labelBest = formatSumbuSingkat(val);
      const yLabel = Math.max(plotTop - 4, plotBottom - h - 8);
      parts.push(
        `<text x="${cx.toFixed(1)}" y="${yLabel.toFixed(1)}" text-anchor="middle" font-size="13" font-weight="bold" fill="${palet.aksenGelap}">${escapeXml(labelBest)}</text>`
      );
    }

    const tgl = item.tanggal;
    const tampilTgl = tgl === 1 || tgl % 5 === 0 || tgl === n;
    if (tampilTgl) {
      parts.push(
        `<text x="${cx.toFixed(1)}" y="${plotBottom + 22}" text-anchor="middle" font-size="13" font-weight="${isBest ? "bold" : "normal"}" fill="${isBest ? palet.aksenGelap : palet.teksLembut}">${tgl}</text>`
      );
    }
  });

  const infoTerbaik = r.hariTerbaik
    ? `Hari terbaik: Tanggal ${r.hariTerbaik.tanggal} (${formatRupiah(r.hariTerbaik.omset)})`
    : "Hari terbaik: -";
  parts.push(
    `<text x="92" y="912" font-size="16" font-weight="bold" fill="${palet.teks}">${escapeXml(infoTerbaik)}</text>`
  );

  return parts.join("\n  ");
}

function bangunMenuTerlaris(r: RingkasanBulanan, palet: PaletLengkap): string {
  const top3 = r.menuTerjual.slice(0, 3);
  if (top3.length === 0) {
    return `<text x="297" y="1120" text-anchor="middle" font-size="18" fill="${palet.teksLembut}">Belum ada menu terjual</text>`;
  }

  const maxQty = Math.max(1, ...top3.map((m) => m.qty));
  const xStart = 92;
  const barFullW = 410;
  const parts: string[] = [];

  top3.forEach((m, idx) => {
    const yBase = 1030 + idx * 72;
    const nama = escapeXml(potongTeks(m.nama, 23));
    const qtyTeks = `${formatAngkaId(m.qty)} terjual`;
    const barW = Math.max(10, (m.qty / maxQty) * barFullW);

    parts.push(
      `<text x="${xStart}" y="${yBase}" font-size="16" font-weight="bold" fill="${palet.teks}">${nama}</text>`
    );
    parts.push(
      `<text x="${xStart + barFullW}" y="${yBase}" text-anchor="end" font-size="15" font-weight="bold" fill="${palet.aksenGelap}">${escapeXml(qtyTeks)}</text>`
    );
    parts.push(
      `<rect x="${xStart}" y="${yBase + 12}" width="${barFullW}" height="14" rx="7" fill="${palet.zebra}" />`
    );
    parts.push(
      `<rect x="${xStart}" y="${yBase + 12}" width="${barW.toFixed(1)}" height="14" rx="7" fill="${palet.aksen}" />`
    );
  });

  return parts.join("\n  ");
}

function bangunDonutMetode(r: RingkasanBulanan, palet: PaletLengkap): string {
  const cx = 648;
  const cy = 1122;
  const radius = 58;
  const strokeW = 24;
  const cadanganWarna = [
    palet.aksen,
    PALET_TEMA.merah.aksen,
    PALET_TEMA.biru.aksen,
    palet.peringatanTeks,
  ];

  const segmen = r.metodeBayar
    .filter((m) => Number.isFinite(m.total) && m.total > 0)
    .map((m, idx) => ({
      label: bersihkanTeks(m.label) || "Lainnya",
      total: m.total,
      persen: m.persen,
      color: warnaMetodeBayarHex(m.label, palet) || cadanganWarna[idx % cadanganWarna.length],
    }));

  const total = segmen.reduce((s, item) => s + item.total, 0);
  const parts: string[] = [];

  if (total <= 0 || segmen.length === 0) {
    parts.push(
      `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${palet.garis}" stroke-width="${strokeW}" />`
    );
    parts.push(
      `<text x="${cx}" y="${cy + 5}" text-anchor="middle" font-size="13" font-weight="bold" fill="${palet.teksLembut}">Rp 0</text>`
    );
    parts.push(
      `<text x="738" y="1125" font-size="16" fill="${palet.teksLembut}">Belum ada data</text>`
    );
    return parts.join("\n  ");
  }

  if (segmen.length === 1) {
    parts.push(
      `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${segmen[0].color}" stroke-width="${strokeW}" />`
    );
  } else {
    let sudut = -Math.PI / 2;
    for (const s of segmen) {
      const fraksi = s.total / total;
      const sapuan = Math.min(Math.PI * 1.999, fraksi * Math.PI * 2);
      if (sapuan > 0.002) {
        const x1 = cx + radius * Math.cos(sudut);
        const y1 = cy + radius * Math.sin(sudut);
        const x2 = cx + radius * Math.cos(sudut + sapuan);
        const y2 = cy + radius * Math.sin(sudut + sapuan);
        const besar = sapuan > Math.PI ? 1 : 0;
        const d = `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius} ${radius} 0 ${besar} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
        parts.push(
          `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${strokeW}" />`
        );
      }
      sudut += fraksi * Math.PI * 2;
    }
  }

  parts.push(
    `<text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="12" fill="${palet.teksLembut}">Omset</text>`
  );
  parts.push(
    `<text x="${cx}" y="${cy + 14}" text-anchor="middle" font-size="15" font-weight="bold" fill="${palet.aksenGelap}">${escapeXml(formatSumbuSingkat(r.omset))}</text>`
  );

  const legend = segmen.slice(0, 4);
  const startY = 1054;
  legend.forEach((s, idx) => {
    const y = startY + idx * 44;
    parts.push(`<circle cx="742" cy="${y}" r="7" fill="${s.color}" />`);
    parts.push(
      `<text x="758" y="${y + 5}" font-size="16" font-weight="bold" fill="${palet.teks}">${escapeXml(potongTeks(s.label, 12))}</text>`
    );
    parts.push(
      `<text x="988" y="${y + 5}" text-anchor="end" font-size="16" font-weight="bold" fill="${palet.teksLembut}">${escapeXml(formatPersen(s.persen))}</text>`
    );
  });

  return parts.join("\n  ");
}

export function buatSvgLaporanBulanan(opsi: BuatSvgLaporanOpsi): string {
  const { r, toko, logoDataUrl, palet, kesimpulan, ringkas, dibuat } = opsi;

  const namaToko = bersihkanTeks(toko.nama) || "Warung Depan Rumah";
  const namaTokoKop = escapeXml(potongTeks(namaToko, 22));
  const inisial = escapeXml(namaToko.slice(0, 1).toUpperCase() || "W");
  const periodeLabel = escapeXml(potongTeks(r.label, 24));
  const statusInfo = warnaStatus(kesimpulan.status, palet);

  const labaBersihTeks = formatRupiah(r.labaBersih);
  const labaUkuran = ukuranAngkaHero(labaBersihTeks);
  const labaWarna = r.labaBersih < 0 ? palet.merahTurun : palet.aksenGelap;
  const barisRingkas = bungkusTeks(ringkas, 66, 2);

  const omsetTeks = formatRupiah(r.omset);
  const hppTeks = formatRupiah(r.hpp);
  const biayaTeks = formatRupiah(r.biaya);
  const trxTeks = formatAngkaId(r.jumlahTransaksi);
  const rataTeks = formatRupiah(r.rataPerPesanan);
  const ringkasanTrxTeks =
    r.jumlahTransaksi === 0
      ? "0 transaksi"
      : `${trxTeks} transaksi - rata-rata ${rataTeks} per pesanan`;
  const diLuarModalSvg =
    r.diLuarModal > 0
      ? `<text x="984" y="400" text-anchor="end" font-size="15" fill="${palet.teksLembut}">${escapeXml(`Di luar modal: ${formatRupiah(r.diLuarModal)} (tidak mengurangi untung)`)}</text>`
      : "";

  let trenOmsetSvg = `<text x="88" y="596" font-size="15" fill="${palet.teksLembut}">Belum ada pembanding</text>`;
  if (r.bulanLalu && r.bulanLalu.persenOmset !== null) {
    const p = r.bulanLalu.persenOmset;
    if (p === 0) {
      trenOmsetSvg = `<text x="88" y="596" font-size="15" fill="${palet.teksLembut}">0% dibanding bulan lalu</text>`;
    } else {
      const naik = p > 0;
      const wTren = naik ? palet.hijauNaik : palet.merahTurun;
      const pts = naik ? "95,584 102,596 88,596" : "88,584 102,584 95,596";
      const lbl = `${naik ? "+" : "-"}${Math.abs(Math.round(p))}% vs bulan lalu`;
      trenOmsetSvg = `<polygon points="${pts}" fill="${wTren}" />
  <text x="110" y="596" font-size="15" font-weight="bold" fill="${wTren}">${escapeXml(lbl)}</text>`;
    }
  }

  const logoSvg = logoDataUrl
    ? `<circle cx="112" cy="95" r="50" fill="${palet.putih}" />
  <image href="${escapeXml(logoDataUrl)}" x="66" y="49" width="92" height="92" preserveAspectRatio="xMidYMid slice" clip-path="url(#logo-clip)" />`
    : `<circle cx="112" cy="95" r="48" fill="${palet.putih}" />
  <text x="112" y="110" text-anchor="middle" font-size="42" font-weight="bold" fill="${palet.aksen}">${inisial}</text>`;

  const catatanBaris = kesimpulan.catatan
    ? bungkusTeks(`Catatan: ${kesimpulan.catatan}`, 96, 2)
    : [];
  const catatanSvg =
    catatanBaris.length > 0
      ? `<rect x="64" y="1278" width="952" height="66" rx="12" fill="${palet.peringatanLatar}" stroke="${palet.garis}" stroke-width="1" />
  ${catatanBaris
    .map(
      (line, idx) =>
        `<text x="86" y="${1304 + idx * 22}" font-size="15" font-weight="bold" fill="${palet.peringatanTeks}">${escapeXml(line)}</text>`
    )
    .join("\n  ")}`
      : "";

  const footerKiri = escapeXml(
    potongTeks(`Dibuat otomatis oleh sistem E-Kasir ${namaToko}`, 60)
  );
  const footerKanan = teksAman(dibuat);

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1440" viewBox="0 0 1080 1440" font-family="Helvetica, Arial, sans-serif">
  <defs>
    <clipPath id="logo-clip">
      <circle cx="112" cy="95" r="46" />
    </clipPath>
  </defs>

  <rect x="0" y="0" width="1080" height="1440" fill="${palet.putih}" />

  <!-- a. Pita kop -->
  <rect x="0" y="0" width="1080" height="190" fill="${palet.aksenGelap}" />
  ${logoSvg}
  <text x="188" y="82" font-size="38" font-weight="bold" fill="${palet.putih}">${namaTokoKop}</text>
  <text x="188" y="114" font-size="16" font-weight="bold" letter-spacing="2" fill="${palet.tint}">LAPORAN BULANAN</text>
  <text x="188" y="154" font-size="30" font-weight="bold" fill="${palet.putih}">${periodeLabel}</text>

  <!-- b. Kartu hero -->
  <rect x="64" y="216" width="952" height="244" rx="18" fill="${palet.zebra}" stroke="${palet.garis}" stroke-width="1.5" />
  <rect x="96" y="242" width="136" height="36" rx="10" fill="${statusInfo.utama}" />
  <text x="164" y="266" text-anchor="middle" font-size="18" font-weight="bold" letter-spacing="1" fill="${palet.putih}">${kesimpulan.status}</text>
  <text x="984" y="266" text-anchor="end" font-size="15" fill="${palet.teksLembut}">${escapeXml(ringkasanTrxTeks)}</text>
  <text x="96" y="308" font-size="16" font-weight="bold" letter-spacing="1.5" fill="${palet.teksLembut}">LABA BERSIH</text>
  <text x="96" y="366" font-size="${labaUkuran}" font-weight="bold" fill="${labaWarna}">${escapeXml(labaBersihTeks)}</text>
  <text x="96" y="400" font-size="18" font-weight="bold" fill="${palet.teks}">Margin ${escapeXml(formatPersen(r.marginBersih))}</text>
  ${diLuarModalSvg}
  ${barisRingkas
    .map(
      (line, idx) =>
        `<text x="96" y="${426 + idx * 22}" font-size="17" fill="${palet.teksLembut}">${escapeXml(line)}</text>`
    )
    .join("\n  ")}

  <!-- c. Tiga kotak angka -->
  <rect x="64" y="480" width="304" height="140" rx="14" fill="${palet.putih}" stroke="${palet.garis}" stroke-width="1.5" />
  <text x="88" y="512" font-size="15" font-weight="bold" letter-spacing="1" fill="${palet.teksLembut}">OMSET</text>
  <text x="88" y="556" font-size="${ukuranAngkaKartu(omsetTeks)}" font-weight="bold" fill="${palet.aksenGelap}">${escapeXml(omsetTeks)}</text>
  ${trenOmsetSvg}

  <rect x="388" y="480" width="304" height="140" rx="14" fill="${palet.putih}" stroke="${palet.garis}" stroke-width="1.5" />
  <text x="412" y="512" font-size="15" font-weight="bold" letter-spacing="1" fill="${palet.teksLembut}">MODAL BARANG</text>
  <text x="412" y="556" font-size="${ukuranAngkaKartu(hppTeks)}" font-weight="bold" fill="${palet.aksenGelap}">${escapeXml(hppTeks)}</text>
  <text x="412" y="596" font-size="15" fill="${palet.teksLembut}">Modal barang terjual</text>

  <rect x="712" y="480" width="304" height="140" rx="14" fill="${palet.putih}" stroke="${palet.garis}" stroke-width="1.5" />
  <text x="736" y="512" font-size="15" font-weight="bold" letter-spacing="1" fill="${palet.teksLembut}">BIAYA OPERASIONAL</text>
  <text x="736" y="556" font-size="${ukuranAngkaKartu(biayaTeks)}" font-weight="bold" fill="${palet.aksenGelap}">${escapeXml(biayaTeks)}</text>
  <text x="736" y="596" font-size="15" fill="${palet.teksLembut}">Pengeluaran operasional</text>

  <!-- d. Kartu Omset Harian -->
  <rect x="64" y="640" width="952" height="290" rx="16" fill="${palet.putih}" stroke="${palet.garis}" stroke-width="1.5" />
  <text x="92" y="678" font-size="22" font-weight="bold" fill="${palet.aksenGelap}">Omset Harian</text>
  ${bangunGrafikHarian(r, palet)}

  <!-- e. Dua kartu berdampingan -->
  <rect x="64" y="950" width="466" height="310" rx="16" fill="${palet.putih}" stroke="${palet.garis}" stroke-width="1.5" />
  <text x="92" y="988" font-size="22" font-weight="bold" fill="${palet.aksenGelap}">Menu Terlaris</text>
  ${bangunMenuTerlaris(r, palet)}

  <rect x="550" y="950" width="466" height="310" rx="16" fill="${palet.putih}" stroke="${palet.garis}" stroke-width="1.5" />
  <text x="578" y="988" font-size="22" font-weight="bold" fill="${palet.aksenGelap}">Metode Bayar</text>
  ${bangunDonutMetode(r, palet)}

  <!-- f. Baris catatan -->
  ${catatanSvg}

  <!-- g. Footer -->
  <line x1="64" y1="1366" x2="1016" y2="1366" stroke="${palet.garis}" stroke-width="1.5" />
  <text x="64" y="1398" font-size="15" fill="${palet.teksLembut}">${footerKiri}</text>
  <text x="1016" y="1398" text-anchor="end" font-size="15" fill="${palet.teksLembut}">${footerKanan}</text>
</svg>`;
}
