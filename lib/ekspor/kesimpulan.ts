import { bulanLabel, geserBulanKey, hariIniWita } from "@/lib/laporan";
import type { RingkasanBulanan, StatusKeuangan } from "@/lib/ringkasan";
import { bersihkanTeks } from "@/lib/ekspor/teks";

export type KesimpulanBulanan = {
  status: StatusKeuangan;
  kalimat: string;
  catatan: string | null;
  kalimatDiLuarModal: string | null;
};

const BULAN_INDO = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

export function formatRupiah(nilai: number): string {
  const bulat = Math.round(Number.isFinite(nilai) ? nilai : 0);
  const absText = Math.abs(bulat)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return bulat < 0 ? `-Rp ${absText}` : `Rp ${absText}`;
}

function formatPersenTeks(nilai: number): string {
  const aman = Number.isFinite(nilai) ? nilai : 0;
  return `${aman.toFixed(1).replace(".", ",")}%`;
}

function formatTanggalIndo(tanggal?: string): string {
  const target = tanggal?.trim() || hariIniWita();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(target);
  if (!match) return bersihkanTeks(target);
  const tahun = Number(match[1]);
  const bulan = Number(match[2]);
  const hari = Number(match[3]);
  const namaBulan = BULAN_INDO[bulan - 1] ?? "";
  return namaBulan ? `${hari} ${namaBulan} ${tahun}` : target;
}

export function buatKesimpulan(
  r: RingkasanBulanan,
  opsi: { berjalan: boolean; tanggalHariIni?: string }
): KesimpulanBulanan {
  const labelBersih = bersihkanTeks(r.label);

  const catatanBagian: string[] = [];
  if (r.produkModalBelumDiisi.length > 0) {
    const namaBersih = r.produkModalBelumDiisi
      .map((nama) => bersihkanTeks(nama))
      .filter(Boolean);
    const tigaPertama = namaBersih.slice(0, 3).join(", ");
    const daftar =
      namaBersih.length > 3 ? `${tigaPertama}, dan lainnya` : tigaPertama;
    if (daftar) {
      catatanBagian.push(
        `Harga modal belum diisi untuk ${daftar}; laba dapat lebih kecil dari angka sebenarnya.`
      );
    }
  }
  if (r.jumlahTransaksi > 0 && r.biaya === 0) {
    catatanBagian.push(
      "Belum ada biaya operasional tercatat; laba bersih belum memperhitungkan biaya seperti listrik, gaji, atau sewa."
    );
  }
  const catatan = catatanBagian.length > 0 ? catatanBagian.join(" ") : null;
  const kalimatDiLuarModal =
    r.diLuarModal > 0
      ? `Di luar modal bulan ini: ${formatRupiah(r.diLuarModal)} (belanja bahan dan cicilan pokok utang). Tidak mengurangi untung karena modal barang sudah mencakup bahan.`
      : null;

  if (r.jumlahTransaksi === 0) {
    return {
      status: "IMPAS",
      kalimat: `Belum ada transaksi tercatat pada ${labelBersih}.`,
      catatan,
      kalimatDiLuarModal,
    };
  }

  const status: StatusKeuangan =
    r.labaBersih > 0 ? "UNTUNG" : r.labaBersih < 0 ? "RUGI" : "IMPAS";

  const periode = opsi.berjalan
    ? `${labelBersih} sampai ${formatTanggalIndo(opsi.tanggalHariIni)}`
    : labelBersih;

  const bagian: string[] = [
    `Pada ${periode}, omset tercatat sebesar ${formatRupiah(r.omset)} dari ${r.jumlahTransaksi} transaksi, dengan laba bersih ${formatRupiah(r.labaBersih)} (margin ${formatPersenTeks(r.marginBersih)}).`,
  ];

  if (r.bulanLalu) {
    const selisihLaba = r.labaBersih - r.bulanLalu.labaBersih;
    const teksSelisihLaba =
      selisihLaba > 0
        ? `laba bersih naik ${formatRupiah(selisihLaba)}`
        : selisihLaba < 0
          ? `laba bersih turun ${formatRupiah(Math.abs(selisihLaba))}`
          : "laba bersih sama seperti bulan lalu";

    if (r.bulanLalu.persenOmset !== null) {
      const p = r.bulanLalu.persenOmset;
      const teksOmset =
        p > 0
          ? `omset naik ${p}%`
          : p < 0
            ? `omset turun ${Math.abs(p)}%`
            : "omset sama seperti bulan lalu";
      bagian.push(`Dibandingkan bulan lalu, ${teksOmset} dan ${teksSelisihLaba}.`);
    } else {
      bagian.push(`Dibandingkan bulan lalu, ${teksSelisihLaba}.`);
    }
  }

  if (status === "RUGI") {
    if (r.hpp > r.omset && r.biaya > 0) {
      bagian.push(
        `Kerugian disebabkan HPP melebihi omset sebesar ${formatRupiah(r.hpp - r.omset)} dan biaya operasional sebesar ${formatRupiah(r.biaya)}.`
      );
    } else if (r.hpp > r.omset) {
      bagian.push(
        `Kerugian disebabkan HPP melebihi omset sebesar ${formatRupiah(r.hpp - r.omset)}.`
      );
    } else {
      bagian.push(
        `Kerugian disebabkan biaya operasional melebihi laba kotor sebesar ${formatRupiah(r.biaya - r.labaKotor)}.`
      );
    }
  }

  return {
    status,
    kalimat: bersihkanTeks(bagian.join(" ")),
    catatan,
    kalimatDiLuarModal,
  };
}

export function buatKalimatRingkas(r: RingkasanBulanan): string {
  if (r.jumlahTransaksi === 0) {
    return "Belum ada transaksi tercatat";
  }
  if (!r.bulanLalu || r.bulanLalu.persenOmset === null) {
    return "Belum ada data bulan sebelumnya";
  }
  const prevLabel = bersihkanTeks(bulanLabel(geserBulanKey(r.bulanKey, -1)));
  const p = r.bulanLalu.persenOmset;
  if (p > 0) {
    return bersihkanTeks(`Omset naik ${p}% dibanding ${prevLabel}`);
  }
  if (p < 0) {
    return bersihkanTeks(`Omset turun ${Math.abs(p)}% dibanding ${prevLabel}`);
  }
  return bersihkanTeks(`Omset sama dibanding ${prevLabel}`);
}
