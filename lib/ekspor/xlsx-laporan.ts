import { hariIniWita } from "@/lib/laporan";
import type { RingkasanBulanan } from "@/lib/ringkasan";
import { buatKesimpulan } from "@/lib/ekspor/kesimpulan";
import {
  FORMAT_ANGKA,
  FORMAT_PERSEN,
  FORMAT_RUPIAH,
  FORMAT_TANGGAL,
  FORMAT_WAKTU,
  aturCetakA4,
  aturLebarKolom,
  borderTipis,
  gayaBarisData,
  gayaBarisHeader,
  gayaBarisTotal,
  hexKeArgb,
  paletDariTema,
  sekarangExcelWita,
  tanggalExcelWita,
} from "@/lib/ekspor/palet";

export type InfoToko = {
  nama: string;
  alamat?: string;
  telepon?: string;
  instagram?: string;
};

const NAMA_HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

function namaHariWita(bulanKey: string, tanggal: number): string {
  const [y, m] = bulanKey.split("-").map(Number);
  const idx = new Date(Date.UTC(y, m - 1, tanggal)).getUTCDay();
  return NAMA_HARI[idx] ?? "";
}

export async function buatXlsxLaporanBulanan(
  r: RingkasanBulanan,
  toko: InfoToko,
  themeColor?: string
): Promise<Blob> {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  const palet = paletDariTema(themeColor);
  const [tahun, bulan] = r.bulanKey.split("-").map(Number);

  // 1. Lembar Ringkasan
  const wsRingkasan = wb.addWorksheet("Ringkasan");
  const kopNama = wsRingkasan.addRow([(toko.nama || "Warung Depan Rumah").toUpperCase()]);
  kopNama.getCell(1).font = {
    name: "Calibri",
    size: 15,
    bold: true,
    color: { argb: hexKeArgb(palet.aksenGelap) },
  };
  if (toko.alamat) {
    const rowAlamat = wsRingkasan.addRow([toko.alamat]);
    rowAlamat.getCell(1).font = {
      name: "Calibri",
      size: 10,
      color: { argb: hexKeArgb(palet.teksLembut) },
    };
  }
  const kontakBagian = [
    toko.telepon ? `Telp/WA: ${toko.telepon}` : "",
    toko.instagram ? `IG: ${toko.instagram}` : "",
  ].filter(Boolean);
  if (kontakBagian.length > 0) {
    const rowKontak = wsRingkasan.addRow([kontakBagian.join(" | ")]);
    rowKontak.getCell(1).font = {
      name: "Calibri",
      size: 10,
      color: { argb: hexKeArgb(palet.teksLembut) },
    };
  }
  const rowJudul = wsRingkasan.addRow([`Laporan Bulanan: ${r.label}`]);
  rowJudul.getCell(1).font = {
    name: "Calibri",
    size: 12,
    bold: true,
    color: { argb: hexKeArgb(palet.aksen) },
  };
  const rowDibuat = wsRingkasan.addRow(["Dibuat:", sekarangExcelWita()]);
  rowDibuat.getCell(1).font = {
    name: "Calibri",
    size: 10,
    color: { argb: hexKeArgb(palet.teksLembut) },
  };
  rowDibuat.getCell(2).numFmt = FORMAT_WAKTU;
  rowDibuat.getCell(2).font = {
    name: "Calibri",
    size: 10,
    color: { argb: hexKeArgb(palet.teksLembut) },
  };

  const hariIni = hariIniWita();
  const kesimpulan = buatKesimpulan(r, {
    berjalan: r.bulanKey === hariIni.slice(0, 7),
    tanggalHariIni: hariIni,
  });
  const warnaStatusTeks =
    kesimpulan.status === "UNTUNG"
      ? palet.hijauNaik
      : kesimpulan.status === "RUGI"
        ? palet.merahTurun
        : palet.peringatanTeks;
  const warnaStatusLatar =
    kesimpulan.status === "UNTUNG"
      ? palet.hijauLatar
      : kesimpulan.status === "RUGI"
        ? palet.merahLatar
        : palet.peringatanLatar;

  wsRingkasan.addRow([]);
  const isiKesimpulan = kesimpulan.catatan
    ? `${kesimpulan.kalimat} Catatan: ${kesimpulan.catatan}`
    : kesimpulan.kalimat;
  const rowKesimpulan = wsRingkasan.addRow([""]);
  wsRingkasan.mergeCells(rowKesimpulan.number, 1, rowKesimpulan.number, 3);
  const selKesimpulan = rowKesimpulan.getCell(1);
  selKesimpulan.value = {
    richText: [
      {
        text: `[${kesimpulan.status}] `,
        font: {
          name: "Calibri",
          size: 10.5,
          bold: true,
          color: { argb: hexKeArgb(warnaStatusTeks) },
        },
      },
      {
        text: isiKesimpulan,
        font: {
          name: "Calibri",
          size: 10,
          color: { argb: hexKeArgb(palet.teks) },
        },
      },
    ],
  };
  selKesimpulan.alignment = { vertical: "middle", horizontal: "left", wrapText: true };
  for (let c = 1; c <= 3; c++) {
    const cell = rowKesimpulan.getCell(c);
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: hexKeArgb(warnaStatusLatar) },
    };
    cell.border = borderTipis(palet);
  }
  const perkiraanBaris = Math.max(
    2,
    Math.ceil((kesimpulan.status.length + 3 + isiKesimpulan.length) / 68)
  );
  rowKesimpulan.height = perkiraanBaris * 15 + 8;

  wsRingkasan.addRow([]);
  const subKeuangan = wsRingkasan.addRow(["Ringkasan Keuangan"]);
  subKeuangan.getCell(1).font = {
    name: "Calibri",
    size: 11.5,
    bold: true,
    color: { argb: hexKeArgb(palet.aksenGelap) },
  };
  const hdrKeu = wsRingkasan.addRow(["Komponen", "Nilai", "Margin"]);
  gayaBarisHeader(hdrKeu, 3, palet);

  const barisKeuangan: { label: string; nilai: number; margin: number | null; bold?: boolean }[] = [
    { label: "Omset", nilai: r.omset, margin: null },
    { label: "HPP (Modal Barang Terjual)", nilai: r.hpp, margin: null },
    { label: "Laba Kotor", nilai: r.labaKotor, margin: r.marginKotor / 100, bold: true },
    { label: "Biaya Operasional", nilai: r.biaya, margin: null },
    { label: "Laba Bersih", nilai: r.labaBersih, margin: r.marginBersih / 100, bold: true },
  ];

  barisKeuangan.forEach((b, idx) => {
    const row = wsRingkasan.addRow([b.label, b.nilai, b.margin ?? ""]);
    const isLabaBersih = b.label === "Laba Bersih";
    gayaBarisData(row, 3, palet, idx % 2 === 1);
    row.getCell(2).numFmt = FORMAT_RUPIAH;
    row.getCell(2).alignment = { vertical: "middle", horizontal: "right" };
    if (b.margin !== null) {
      row.getCell(3).numFmt = FORMAT_PERSEN;
      row.getCell(3).alignment = { vertical: "middle", horizontal: "right" };
    }
    if (b.bold) {
      const warna = isLabaBersih
        ? hexKeArgb(r.labaBersih >= 0 ? palet.hijauNaik : palet.merahTurun)
        : hexKeArgb(palet.teks);
      for (let c = 1; c <= 3; c++) {
        row.getCell(c).font = { name: "Calibri", size: 10.5, bold: true, color: { argb: warna } };
      }
    }
  });

  if (r.diLuarModal > 0) {
    wsRingkasan.addRow([]);
    const rowDiLuar = wsRingkasan.addRow([
      "Di Luar Modal (tidak mengurangi untung)",
      r.diLuarModal,
      "",
    ]);
    gayaBarisData(rowDiLuar, 3, palet, false, palet.zebra);
    rowDiLuar.getCell(1).font = {
      name: "Calibri",
      size: 10.5,
      bold: true,
      color: { argb: hexKeArgb(palet.teks) },
    };
    rowDiLuar.getCell(2).numFmt = FORMAT_RUPIAH;
    rowDiLuar.getCell(2).alignment = { vertical: "middle", horizontal: "right" };
    rowDiLuar.getCell(2).font = {
      name: "Calibri",
      size: 10.5,
      bold: true,
      color: { argb: hexKeArgb(palet.teks) },
    };

    if (kesimpulan.kalimatDiLuarModal) {
      const rowCatatanDiLuar = wsRingkasan.addRow([kesimpulan.kalimatDiLuarModal]);
      wsRingkasan.mergeCells(rowCatatanDiLuar.number, 1, rowCatatanDiLuar.number, 3);
      rowCatatanDiLuar.getCell(1).alignment = {
        vertical: "middle",
        horizontal: "left",
        wrapText: true,
      };
      for (let c = 1; c <= 3; c++) {
        const cell = rowCatatanDiLuar.getCell(c);
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: hexKeArgb(palet.peringatanLatar) },
        };
        cell.font = {
          name: "Calibri",
          size: 10,
          bold: true,
          color: { argb: hexKeArgb(palet.peringatanTeks) },
        };
        cell.border = borderTipis(palet);
      }
      const perkiraanBarisDiLuar = Math.max(
        2,
        Math.ceil(kesimpulan.kalimatDiLuarModal.length / 72)
      );
      rowCatatanDiLuar.height = perkiraanBarisDiLuar * 15 + 8;
    }
  }

  wsRingkasan.addRow([]);
  const subStat = wsRingkasan.addRow(["Statistik"]);
  subStat.getCell(1).font = {
    name: "Calibri",
    size: 11.5,
    bold: true,
    color: { argb: hexKeArgb(palet.aksenGelap) },
  };
  const hdrStat = wsRingkasan.addRow(["Metrik", "Nilai", "Keterangan"]);
  gayaBarisHeader(hdrStat, 3, palet);

  const barisStat: [string, string | number, string | number, string?][] = [
    ["Jumlah Transaksi", r.jumlahTransaksi, "Pesanan lunas", FORMAT_ANGKA],
    ["Rata-rata per Pesanan", r.rataPerPesanan, "", FORMAT_RUPIAH],
    ["Rata-rata Pesanan per Hari", Number(r.rataPesananPerHari.toFixed(1)), "", "0.0"],
    [
      "Hari Terbaik",
      r.hariTerbaik ? r.hariTerbaik.omset : "-",
      r.hariTerbaik ? `Tanggal ${r.hariTerbaik.tanggal}` : "Belum ada data",
      r.hariTerbaik ? FORMAT_RUPIAH : undefined,
    ],
    [
      "Jam Tersibuk",
      r.jamTersibuk ? `${String(r.jamTersibuk.jam).padStart(2, "0")}:00 WITA` : "-",
      r.jamTersibuk ? `${r.jamTersibuk.jumlah} transaksi` : "Belum ada data",
    ],
  ];

  barisStat.forEach((s, idx) => {
    const row = wsRingkasan.addRow([s[0], s[1], s[2]]);
    gayaBarisData(row, 3, palet, idx % 2 === 1);
    if (s[3]) {
      row.getCell(2).numFmt = s[3];
      row.getCell(2).alignment = { vertical: "middle", horizontal: "right" };
    }
  });

  if (r.bulanLalu) {
    wsRingkasan.addRow([]);
    const subPrev = wsRingkasan.addRow(["Perbandingan dengan Bulan Lalu"]);
    subPrev.getCell(1).font = {
      name: "Calibri",
      size: 11.5,
      bold: true,
      color: { argb: hexKeArgb(palet.aksenGelap) },
    };
    const hdrPrev = wsRingkasan.addRow(["Indikator", "Nilai"]);
    gayaBarisHeader(hdrPrev, 2, palet);

    const prevRows: [string, string | number, string?][] = [
      ["Omset Bulan Lalu", r.bulanLalu.omset, FORMAT_RUPIAH],
      ["Laba Bersih Bulan Lalu", r.bulanLalu.labaBersih, FORMAT_RUPIAH],
      ["Transaksi Bulan Lalu", r.bulanLalu.jumlahTransaksi, FORMAT_ANGKA],
      [
        "Perubahan Omset",
        r.bulanLalu.persenOmset !== null ? r.bulanLalu.persenOmset / 100 : "-",
        r.bulanLalu.persenOmset !== null ? FORMAT_PERSEN : undefined,
      ],
    ];
    prevRows.forEach((p, idx) => {
      const row = wsRingkasan.addRow([p[0], p[1]]);
      gayaBarisData(row, 2, palet, idx % 2 === 1);
      if (p[2]) {
        row.getCell(2).numFmt = p[2];
        row.getCell(2).alignment = { vertical: "middle", horizontal: "right" };
      }
    });
  }

  if (r.produkModalBelumDiisi.length > 0) {
    wsRingkasan.addRow([]);
    const warnRow = wsRingkasan.addRow([
      `Catatan: Harga modal belum diisi untuk: ${r.produkModalBelumDiisi.join(", ")}`,
    ]);
    warnRow.getCell(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: hexKeArgb(palet.peringatanLatar) },
    };
    warnRow.getCell(1).font = {
      name: "Calibri",
      size: 10,
      bold: true,
      color: { argb: hexKeArgb(palet.peringatanTeks) },
    };
  }

  aturLebarKolom(wsRingkasan, { 1: 40, 2: 22, 3: 20 });
  aturCetakA4(wsRingkasan, "portrait");

  // 2. Lembar Harian
  const wsHarian = wb.addWorksheet("Harian");
  const hdrHarian = wsHarian.addRow(["Tanggal", "Hari", "Jumlah Transaksi", "Omset"]);
  gayaBarisHeader(hdrHarian, 4, palet);
  let totalTrxHarian = 0;
  let totalOmsetHarian = 0;

  r.omsetHarian.forEach((item, idx) => {
    const tglExcel = new Date(Date.UTC(tahun, bulan - 1, item.tanggal));
    const isTerbaik = r.hariTerbaik?.tanggal === item.tanggal;
    const row = wsHarian.addRow([
      tglExcel,
      namaHariWita(r.bulanKey, item.tanggal),
      item.jumlah,
      item.omset,
    ]);
    gayaBarisData(row, 4, palet, idx % 2 === 1, isTerbaik ? palet.tint : undefined);
    row.getCell(1).numFmt = FORMAT_TANGGAL;
    row.getCell(3).numFmt = FORMAT_ANGKA;
    row.getCell(3).alignment = { vertical: "middle", horizontal: "right" };
    row.getCell(4).numFmt = FORMAT_RUPIAH;
    row.getCell(4).alignment = { vertical: "middle", horizontal: "right" };
    totalTrxHarian += item.jumlah;
    totalOmsetHarian += item.omset;
  });

  const totHarian = wsHarian.addRow(["Total", "", totalTrxHarian, totalOmsetHarian]);
  gayaBarisTotal(totHarian, 4, palet);
  totHarian.getCell(3).numFmt = FORMAT_ANGKA;
  totHarian.getCell(3).alignment = { vertical: "middle", horizontal: "right" };
  totHarian.getCell(4).numFmt = FORMAT_RUPIAH;
  totHarian.getCell(4).alignment = { vertical: "middle", horizontal: "right" };

  aturLebarKolom(wsHarian, { 1: 15, 2: 12, 3: 18, 4: 18 });
  aturCetakA4(wsHarian, "portrait", 1, 4, true, true);

  // 3. Lembar Menu Terjual
  const wsMenu = wb.addWorksheet("Menu Terjual");
  const hdrMenu = wsMenu.addRow(["Peringkat", "Menu", "Jumlah Terjual", "Omset"]);
  gayaBarisHeader(hdrMenu, 4, palet);
  let totalQtyMenu = 0;
  let totalOmsetMenu = 0;

  r.menuTerjual.forEach((m, idx) => {
    const row = wsMenu.addRow([idx + 1, m.nama, m.qty, m.omset]);
    gayaBarisData(row, 4, palet, idx % 2 === 1);
    row.getCell(1).numFmt = FORMAT_ANGKA;
    row.getCell(1).alignment = { vertical: "middle", horizontal: "center" };
    row.getCell(3).numFmt = FORMAT_ANGKA;
    row.getCell(3).alignment = { vertical: "middle", horizontal: "right" };
    row.getCell(4).numFmt = FORMAT_RUPIAH;
    row.getCell(4).alignment = { vertical: "middle", horizontal: "right" };
    totalQtyMenu += m.qty;
    totalOmsetMenu += m.omset;
  });

  const totMenu = wsMenu.addRow(["", "Total", totalQtyMenu, totalOmsetMenu]);
  gayaBarisTotal(totMenu, 4, palet);
  totMenu.getCell(3).numFmt = FORMAT_ANGKA;
  totMenu.getCell(3).alignment = { vertical: "middle", horizontal: "right" };
  totMenu.getCell(4).numFmt = FORMAT_RUPIAH;
  totMenu.getCell(4).alignment = { vertical: "middle", horizontal: "right" };

  aturLebarKolom(wsMenu, { 1: 12, 2: 32, 3: 16, 4: 18 });
  aturCetakA4(wsMenu, "portrait", 1, 4, true, true);

  // 4. Lembar Metode Bayar
  const wsMetode = wb.addWorksheet("Metode Bayar");
  const hdrMetode = wsMetode.addRow(["Metode", "Jumlah Transaksi", "Total", "Persen"]);
  gayaBarisHeader(hdrMetode, 4, palet);
  let totalTrxMetode = 0;
  let totalNilaiMetode = 0;

  r.metodeBayar.forEach((m, idx) => {
    const row = wsMetode.addRow([m.label, m.jumlahTransaksi, m.total, m.persen / 100]);
    gayaBarisData(row, 4, palet, idx % 2 === 1);
    row.getCell(2).numFmt = FORMAT_ANGKA;
    row.getCell(2).alignment = { vertical: "middle", horizontal: "right" };
    row.getCell(3).numFmt = FORMAT_RUPIAH;
    row.getCell(3).alignment = { vertical: "middle", horizontal: "right" };
    row.getCell(4).numFmt = FORMAT_PERSEN;
    row.getCell(4).alignment = { vertical: "middle", horizontal: "right" };
    totalTrxMetode += m.jumlahTransaksi;
    totalNilaiMetode += m.total;
  });

  const totMetode = wsMetode.addRow([
    "Total",
    totalTrxMetode,
    totalNilaiMetode,
    totalNilaiMetode > 0 ? 1 : 0,
  ]);
  gayaBarisTotal(totMetode, 4, palet);
  totMetode.getCell(2).numFmt = FORMAT_ANGKA;
  totMetode.getCell(2).alignment = { vertical: "middle", horizontal: "right" };
  totMetode.getCell(3).numFmt = FORMAT_RUPIAH;
  totMetode.getCell(3).alignment = { vertical: "middle", horizontal: "right" };
  totMetode.getCell(4).numFmt = FORMAT_PERSEN;
  totMetode.getCell(4).alignment = { vertical: "middle", horizontal: "right" };

  aturLebarKolom(wsMetode, { 1: 22, 2: 18, 3: 18, 4: 12 });
  aturCetakA4(wsMetode, "portrait", 1, 4, true, false);

  // 5. Lembar Pengeluaran
  const wsExp = wb.addWorksheet("Pengeluaran");
  const subOp = wsExp.addRow(["Biaya Operasional per Kategori"]);
  wsExp.mergeCells(subOp.number, 1, subOp.number, 4);
  subOp.getCell(1).font = {
    name: "Calibri",
    size: 11.5,
    bold: true,
    color: { argb: hexKeArgb(palet.aksenGelap) },
  };
  const hdrKat = wsExp.addRow(["Kategori", "Jumlah Item", "Total", "Persen"]);
  gayaBarisHeader(hdrKat, 4, palet);
  let totalItemExp = 0;
  let totalExp = 0;

  r.pengeluaranKategori.forEach((k, idx) => {
    const row = wsExp.addRow([k.label, k.jumlah, k.total, k.persen / 100]);
    gayaBarisData(row, 4, palet, idx % 2 === 1);
    row.getCell(2).numFmt = FORMAT_ANGKA;
    row.getCell(2).alignment = { vertical: "middle", horizontal: "right" };
    row.getCell(3).numFmt = FORMAT_RUPIAH;
    row.getCell(3).alignment = { vertical: "middle", horizontal: "right" };
    row.getCell(4).numFmt = FORMAT_PERSEN;
    row.getCell(4).alignment = { vertical: "middle", horizontal: "right" };
    totalItemExp += k.jumlah;
    totalExp += k.total;
  });

  const totKat = wsExp.addRow(["Total", totalItemExp, totalExp, totalExp > 0 ? 1 : 0]);
  gayaBarisTotal(totKat, 4, palet);
  totKat.getCell(2).numFmt = FORMAT_ANGKA;
  totKat.getCell(2).alignment = { vertical: "middle", horizontal: "right" };
  totKat.getCell(3).numFmt = FORMAT_RUPIAH;
  totKat.getCell(3).alignment = { vertical: "middle", horizontal: "right" };
  totKat.getCell(4).numFmt = FORMAT_PERSEN;
  totKat.getCell(4).alignment = { vertical: "middle", horizontal: "right" };

  if (r.diLuarModalKategori.length > 0) {
    wsExp.addRow([]);
    const subDiLuar = wsExp.addRow(["Di Luar Modal per Kategori"]);
    wsExp.mergeCells(subDiLuar.number, 1, subDiLuar.number, 3);
    subDiLuar.getCell(1).font = {
      name: "Calibri",
      size: 11.5,
      bold: true,
      color: { argb: hexKeArgb(palet.aksenGelap) },
    };
    const hdrDiLuar = wsExp.addRow(["Kategori", "Jumlah Catatan", "Total"]);
    gayaBarisHeader(hdrDiLuar, 3, palet);
    let totalItemDiLuar = 0;
    let totalDiLuar = 0;

    r.diLuarModalKategori.forEach((k, idx) => {
      const row = wsExp.addRow([k.kategori, k.jumlah, k.total]);
      gayaBarisData(row, 3, palet, idx % 2 === 1);
      row.getCell(2).numFmt = FORMAT_ANGKA;
      row.getCell(2).alignment = { vertical: "middle", horizontal: "right" };
      row.getCell(3).numFmt = FORMAT_RUPIAH;
      row.getCell(3).alignment = { vertical: "middle", horizontal: "right" };
      totalItemDiLuar += k.jumlah;
      totalDiLuar += k.total;
    });

    const totDiLuar = wsExp.addRow(["Total", totalItemDiLuar, totalDiLuar]);
    gayaBarisTotal(totDiLuar, 3, palet);
    totDiLuar.getCell(2).numFmt = FORMAT_ANGKA;
    totDiLuar.getCell(2).alignment = { vertical: "middle", horizontal: "right" };
    totDiLuar.getCell(3).numFmt = FORMAT_RUPIAH;
    totDiLuar.getCell(3).alignment = { vertical: "middle", horizontal: "right" };
  }

  wsExp.addRow([]);
  const subRinci = wsExp.addRow(["Rincian Pengeluaran"]);
  wsExp.mergeCells(subRinci.number, 1, subRinci.number, 5);
  subRinci.getCell(1).font = {
    name: "Calibri",
    size: 11.5,
    bold: true,
    color: { argb: hexKeArgb(palet.aksenGelap) },
  };
  const hdrRinci = wsExp.addRow(["Tanggal", "Kategori", "Keterangan", "Kelompok", "Nominal"]);
  gayaBarisHeader(hdrRinci, 5, palet);
  const headerRinciRowNum = hdrRinci.number;
  const startRinciRow = headerRinciRowNum + 1;

  let totalRinciOperasional = 0;
  let totalRinciDiLuarModal = 0;

  r.pengeluaranRinci.forEach((e, idx) => {
    const tgl = tanggalExcelWita(e.tanggal, false);
    const labelKelompok = e.kelompok === "di_luar_modal" ? "Di luar modal" : "Operasional";
    const row = wsExp.addRow([
      tgl ?? e.tanggal,
      e.kategori,
      e.keterangan || "-",
      labelKelompok,
      e.nominal,
    ]);
    gayaBarisData(row, 5, palet, idx % 2 === 1);
    if (tgl) row.getCell(1).numFmt = FORMAT_TANGGAL;
    row.getCell(4).alignment = { vertical: "middle", horizontal: "center" };
    row.getCell(5).numFmt = FORMAT_RUPIAH;
    row.getCell(5).alignment = { vertical: "middle", horizontal: "right" };
    if (e.kelompok === "di_luar_modal") {
      totalRinciDiLuarModal += e.nominal;
    } else {
      totalRinciOperasional += e.nominal;
    }
  });

  const totalRinciSemua = totalRinciOperasional + totalRinciDiLuarModal;
  const adaRinci = r.pengeluaranRinci.length > 0;
  const endRinciRow = startRinciRow + r.pengeluaranRinci.length - 1;

  const barisTotalRinci: {
    label: string;
    nilai: number | { formula: string; result: number };
    utama?: boolean;
  }[] = [
    {
      label: "Total Biaya Operasional",
      nilai: adaRinci
        ? {
            formula: `SUMIF(D${startRinciRow}:D${endRinciRow},"Operasional",E${startRinciRow}:E${endRinciRow})`,
            result: totalRinciOperasional,
          }
        : 0,
    },
    {
      label: "Total Di Luar Modal",
      nilai: adaRinci
        ? {
            formula: `SUMIF(D${startRinciRow}:D${endRinciRow},"Di luar modal",E${startRinciRow}:E${endRinciRow})`,
            result: totalRinciDiLuarModal,
          }
        : 0,
    },
    {
      label: "Total Semua Pengeluaran",
      nilai: adaRinci
        ? {
            formula: `SUM(E${startRinciRow}:E${endRinciRow})`,
            result: totalRinciSemua,
          }
        : 0,
      utama: true,
    },
  ];

  barisTotalRinci.forEach((b) => {
    const row = wsExp.addRow([b.label, "", "", "", b.nilai]);
    wsExp.mergeCells(row.number, 1, row.number, 4);
    if (b.utama) {
      gayaBarisTotal(row, 5, palet);
    } else {
      gayaBarisData(row, 5, palet, false, palet.zebra);
      row.getCell(1).font = {
        name: "Calibri",
        size: 10.5,
        bold: true,
        color: { argb: hexKeArgb(palet.aksenGelap) },
      };
      row.getCell(5).font = {
        name: "Calibri",
        size: 10.5,
        bold: true,
        color: { argb: hexKeArgb(palet.aksenGelap) },
      };
    }
    row.getCell(1).alignment = { vertical: "middle", horizontal: "left" };
    row.getCell(5).numFmt = FORMAT_RUPIAH;
    row.getCell(5).alignment = { vertical: "middle", horizontal: "right" };
  });

  aturLebarKolom(wsExp, { 1: 24, 2: 22, 3: 30, 4: 16, 5: 18 });
  aturCetakA4(wsExp, "landscape", headerRinciRowNum, 5, false, true);

  // 6. Lembar Jam Ramai
  const wsJam = wb.addWorksheet("Jam Ramai");
  const hdrJam = wsJam.addRow(["Jam", "Jumlah Transaksi"]);
  gayaBarisHeader(hdrJam, 2, palet);
  let totalJamTrx = 0;

  r.perJam.forEach((jumlah, jam) => {
    const isRamai = r.jamTersibuk?.jam === jam;
    const row = wsJam.addRow([`${String(jam).padStart(2, "0")}:00`, jumlah]);
    gayaBarisData(row, 2, palet, jam % 2 === 1, isRamai ? palet.tint : undefined);
    row.getCell(1).alignment = { vertical: "middle", horizontal: "center" };
    row.getCell(2).numFmt = FORMAT_ANGKA;
    row.getCell(2).alignment = { vertical: "middle", horizontal: "right" };
    totalJamTrx += jumlah;
  });

  const totJam = wsJam.addRow(["Total", totalJamTrx]);
  gayaBarisTotal(totJam, 2, palet);
  totJam.getCell(2).numFmt = FORMAT_ANGKA;
  totJam.getCell(2).alignment = { vertical: "middle", horizontal: "right" };

  aturLebarKolom(wsJam, { 1: 14, 2: 20 });
  aturCetakA4(wsJam, "portrait", 1, 2, true, false);

  // 7. Lembar Tren
  const wsTren = wb.addWorksheet("Tren");
  const hdrTren = wsTren.addRow([
    "Bulan",
    "Omset",
    "HPP",
    "Biaya Operasional",
    "Di Luar Modal",
    "Laba Bersih",
    "Jumlah Transaksi",
  ]);
  gayaBarisHeader(hdrTren, 7, palet);

  r.tren.forEach((t, idx) => {
    const row = wsTren.addRow([
      t.label,
      t.omset,
      t.hpp,
      t.biaya,
      t.diLuarModal,
      t.labaBersih,
      t.jumlahTransaksi,
    ]);
    gayaBarisData(row, 7, palet, idx % 2 === 1);
    for (const col of [2, 3, 4, 5, 6]) {
      row.getCell(col).numFmt = FORMAT_RUPIAH;
      row.getCell(col).alignment = { vertical: "middle", horizontal: "right" };
    }
    row.getCell(7).numFmt = FORMAT_ANGKA;
    row.getCell(7).alignment = { vertical: "middle", horizontal: "right" };
  });

  aturLebarKolom(wsTren, { 1: 14, 2: 18, 3: 18, 4: 20, 5: 18, 6: 18, 7: 18 });
  aturCetakA4(wsTren, "landscape", 1, 7, true, false);

  wb.views = [
    {
      x: 0,
      y: 0,
      width: 10000,
      height: 20000,
      firstSheet: 0,
      activeTab: 0,
      visibility: "visible",
    },
  ];

  const buffer = await wb.xlsx.writeBuffer();
  return new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}
