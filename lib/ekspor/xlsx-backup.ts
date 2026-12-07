import { kelompokKategori } from "@/lib/kategori";
import { formatJamMenitWita, hariIniWita } from "@/lib/laporan";
import {
  buatRekapBulanan,
  buatRingkasanBulanan,
  type StatusKeuangan,
} from "@/lib/ringkasan";
import type { DataBackup } from "@/lib/ekspor/ambil-data";
import { buatKesimpulan, formatRupiah } from "@/lib/ekspor/kesimpulan";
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
  type PaletLengkap,
} from "@/lib/ekspor/palet";
import type { InfoToko } from "@/lib/ekspor/xlsx-laporan";

const BULAN_MULAI = "2026-09";

function warnaStatusExcel(status: StatusKeuangan, palet: PaletLengkap) {
  if (status === "UNTUNG") {
    return { teks: palet.hijauNaik, latar: palet.hijauLatar };
  }
  if (status === "RUGI") {
    return { teks: palet.merahTurun, latar: palet.merahLatar };
  }
  return { teks: palet.peringatanTeks, latar: palet.peringatanLatar };
}

export async function buatXlsxBackupLengkap(
  data: DataBackup,
  toko: InfoToko,
  themeColor?: string,
  logoDataUrl?: string | null
): Promise<{ blob: Blob; jumlah: Record<string, number> }> {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  const palet = paletDariTema(themeColor);

  const stafMap: Record<string, { nama: string; role: string }> = {};
  for (const s of data.staf) {
    stafMap[s.id] = { nama: s.nama, role: s.role };
  }

  let jumlahItemPesanan = 0;
  for (const o of data.orders) {
    jumlahItemPesanan += o.items.length;
  }

  const hariIni = hariIniWita();
  const bulanBerjalanKey = hariIni.slice(0, 7);
  const bulanSampai = bulanBerjalanKey >= BULAN_MULAI ? bulanBerjalanKey : BULAN_MULAI;

  const rekap = buatRekapBulanan({
    orders: data.orders,
    expenses: data.expenses,
    menuModalMap: data.menuModal,
    orderModalMap: data.orderModal,
    bulanSampai,
    bulanMulai: BULAN_MULAI,
  });

  const ringkasanBerjalan = buatRingkasanBulanan({
    orders: data.orders,
    expenses: data.expenses,
    menuModalMap: data.menuModal,
    orderModalMap: data.orderModal,
    bulanKey: bulanBerjalanKey,
    bulanMulai: BULAN_MULAI,
  });

  const kesimpulanBerjalan = buatKesimpulan(ringkasanBerjalan, {
    berjalan: true,
    tanggalHariIni: hariIni,
  });

  const jumlah: Record<string, number> = {
    "Rekap Bulanan": rekap.length,
    Pesanan: data.orders.length,
    "Item Pesanan": jumlahItemPesanan,
    Menu: data.menu.length,
    Pengeluaran: data.expenses.length,
    Gaji: data.salaries.length,
    Absensi: data.absensi.length,
    Pengaturan: data.settings.length,
    Staf: data.staf.length,
  };

  // 1. Lembar Rekap Bulanan (lembar pertama & aktif)
  const wsRekap = wb.addWorksheet("Rekap Bulanan");

  let logoDipasang = false;
  if (logoDataUrl && logoDataUrl.startsWith("data:image/png;base64,")) {
    try {
      const base64 = logoDataUrl.slice("data:image/png;base64,".length);
      if (base64.length > 0) {
        const imageId = wb.addImage({ base64, extension: "png" });
        wsRekap.addImage(imageId, {
          tl: { col: 0.15, row: 0.15 },
          ext: { width: 48, height: 48 },
        });
        logoDipasang = true;
      }
    } catch {
      logoDipasang = false;
    }
  }

  const kopCol = logoDipasang ? 2 : 1;
  const rowKopNama = wsRekap.addRow([]);
  rowKopNama.height = 20;
  rowKopNama.getCell(kopCol).value = (toko.nama || "Warung Depan Rumah").toUpperCase();
  rowKopNama.getCell(kopCol).font = {
    name: "Calibri",
    size: 15,
    bold: true,
    color: { argb: hexKeArgb(palet.aksenGelap) },
  };

  const rowKopJudul = wsRekap.addRow([]);
  rowKopJudul.height = 18;
  rowKopJudul.getCell(kopCol).value = "Rekap Keuangan Bulanan";
  rowKopJudul.getCell(kopCol).font = {
    name: "Calibri",
    size: 12,
    bold: true,
    color: { argb: hexKeArgb(palet.aksen) },
  };

  const rowKopDibuat = wsRekap.addRow([]);
  rowKopDibuat.height = 18;
  rowKopDibuat.getCell(kopCol).value = "Dibuat pada (WITA):";
  rowKopDibuat.getCell(kopCol).font = {
    name: "Calibri",
    size: 10,
    color: { argb: hexKeArgb(palet.teksLembut) },
  };
  rowKopDibuat.getCell(kopCol + 1).value = sekarangExcelWita();
  rowKopDibuat.getCell(kopCol + 1).numFmt = FORMAT_WAKTU;
  rowKopDibuat.getCell(kopCol + 1).font = {
    name: "Calibri",
    size: 10,
    color: { argb: hexKeArgb(palet.teksLembut) },
  };

  wsRekap.addRow([]);

  const bulanLengkap = rekap.filter((item) => item.bulanKey < bulanBerjalanKey);
  let kalimatTambahan = "";
  if (bulanLengkap.length > 0) {
    const rataLabaLengkap =
      bulanLengkap.reduce((sum, item) => sum + item.labaBersih, 0) / bulanLengkap.length;
    const selisih = ringkasanBerjalan.labaBersih - rataLabaLengkap;
    if (selisih > 0) {
      kalimatTambahan = ` Laba bersih bulan berjalan lebih tinggi ${formatRupiah(selisih)} dibanding rata-rata bulan lengkap sebelumnya (${formatRupiah(rataLabaLengkap)}).`;
    } else if (selisih < 0) {
      kalimatTambahan = ` Laba bersih bulan berjalan lebih rendah ${formatRupiah(Math.abs(selisih))} dibanding rata-rata bulan lengkap sebelumnya (${formatRupiah(rataLabaLengkap)}).`;
    } else {
      kalimatTambahan = ` Laba bersih bulan berjalan sama dengan rata-rata bulan lengkap sebelumnya (${formatRupiah(rataLabaLengkap)}).`;
    }
  }

  const teksKesimpulanRekap = `${kesimpulanBerjalan.kalimat}${kalimatTambahan}`;
  const warnaKesimpulan = warnaStatusExcel(kesimpulanBerjalan.status, palet);
  const rowKesimpulanRekap = wsRekap.addRow([""]);
  wsRekap.mergeCells(rowKesimpulanRekap.number, 1, rowKesimpulanRekap.number, 11);
  const cellKesimpulanRekap = rowKesimpulanRekap.getCell(1);
  cellKesimpulanRekap.value = {
    richText: [
      {
        text: `[${kesimpulanBerjalan.status}] `,
        font: {
          name: "Calibri",
          size: 10.5,
          bold: true,
          color: { argb: hexKeArgb(warnaKesimpulan.teks) },
        },
      },
      {
        text: teksKesimpulanRekap,
        font: {
          name: "Calibri",
          size: 10,
          color: { argb: hexKeArgb(palet.teks) },
        },
      },
    ],
  };
  cellKesimpulanRekap.alignment = { vertical: "middle", horizontal: "left", wrapText: true };
  for (let c = 1; c <= 11; c++) {
    const cell = rowKesimpulanRekap.getCell(c);
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: hexKeArgb(warnaKesimpulan.latar) },
    };
    cell.border = borderTipis(palet);
  }
  const barisKesimpulan = Math.max(2, Math.ceil(teksKesimpulanRekap.length / 135));
  rowKesimpulanRekap.height = barisKesimpulan * 15 + 8;

  wsRekap.addRow([]);

  const hdrRekap = wsRekap.addRow([
    "Bulan",
    "Transaksi",
    "Omset",
    "HPP",
    "Laba Kotor",
    "Biaya Operasional",
    "Laba Bersih",
    "Margin Bersih",
    "Perubahan Omset vs Bulan Lalu",
    "Status",
    "Di Luar Modal (info)",
  ]);
  gayaBarisHeader(hdrRekap, 11, palet);
  const headerRekapRowNum = hdrRekap.number;
  const startDataRow = headerRekapRowNum + 1;

  let totTrx = 0;
  let totOmset = 0;
  let totHpp = 0;
  let totBiaya = 0;
  let totDiLuarModal = 0;

  rekap.forEach((item, idx) => {
    const isBerjalan = item.bulanKey === bulanBerjalanKey;
    const rowNum = startDataRow + idx;
    const marginFraksi = item.omset > 0 ? item.labaBersih / item.omset : 0;

    const row = wsRekap.addRow([
      isBerjalan ? `${item.label} (berjalan)` : item.label,
      item.jumlahTransaksi,
      item.omset,
      item.hpp,
      { formula: `C${rowNum}-D${rowNum}`, result: item.labaKotor },
      item.biaya,
      { formula: `E${rowNum}-F${rowNum}`, result: item.labaBersih },
      { formula: `IF(C${rowNum}>0,G${rowNum}/C${rowNum},0)`, result: marginFraksi },
      item.persenOmsetDariBulanLalu !== null ? item.persenOmsetDariBulanLalu / 100 : "-",
      item.status,
      item.diLuarModal,
    ]);

    gayaBarisData(row, 11, palet, idx % 2 === 1, isBerjalan ? palet.tint : undefined);
    if (isBerjalan) {
      row.getCell(1).font = {
        name: "Calibri",
        size: 10.5,
        bold: true,
        color: { argb: hexKeArgb(palet.aksenGelap) },
      };
    }

    row.getCell(2).numFmt = FORMAT_ANGKA;
    row.getCell(2).alignment = { vertical: "middle", horizontal: "right" };
    for (const c of [3, 4, 5, 6, 7]) {
      row.getCell(c).numFmt = FORMAT_RUPIAH;
      row.getCell(c).alignment = { vertical: "middle", horizontal: "right" };
    }
    if (item.labaBersih < 0) {
      row.getCell(7).font = {
        name: "Calibri",
        size: 10.5,
        bold: true,
        color: { argb: hexKeArgb(palet.merahTurun) },
      };
    }

    row.getCell(8).numFmt = FORMAT_PERSEN;
    row.getCell(8).alignment = { vertical: "middle", horizontal: "right" };

    if (item.persenOmsetDariBulanLalu !== null) {
      row.getCell(9).numFmt = FORMAT_PERSEN;
      row.getCell(9).alignment = { vertical: "middle", horizontal: "right" };
    } else {
      row.getCell(9).alignment = { vertical: "middle", horizontal: "center" };
    }

    const stWarna = warnaStatusExcel(item.status, palet);
    row.getCell(10).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: hexKeArgb(stWarna.latar) },
    };
    row.getCell(10).font = {
      name: "Calibri",
      size: 10.5,
      bold: true,
      color: { argb: hexKeArgb(stWarna.teks) },
    };
    row.getCell(10).alignment = { vertical: "middle", horizontal: "center" };
    row.getCell(11).numFmt = FORMAT_RUPIAH;
    row.getCell(11).alignment = { vertical: "middle", horizontal: "right" };

    totTrx += item.jumlahTransaksi;
    totOmset += item.omset;
    totHpp += item.hpp;
    totBiaya += item.biaya;
    totDiLuarModal += item.diLuarModal;
  });

  const endDataRow = startDataRow + rekap.length - 1;
  const totRowNum = endDataRow + 1;
  const totLabaKotor = totOmset - totHpp;
  const totLabaBersih = totLabaKotor - totBiaya;
  const totMargin = totOmset > 0 ? totLabaBersih / totOmset : 0;
  const totStatus: StatusKeuangan =
    totLabaBersih > 0 ? "UNTUNG" : totLabaBersih < 0 ? "RUGI" : "IMPAS";

  const rowTotal = wsRekap.addRow([
    "Total",
    { formula: `SUM(B${startDataRow}:B${endDataRow})`, result: totTrx },
    { formula: `SUM(C${startDataRow}:C${endDataRow})`, result: totOmset },
    { formula: `SUM(D${startDataRow}:D${endDataRow})`, result: totHpp },
    { formula: `C${totRowNum}-D${totRowNum}`, result: totLabaKotor },
    { formula: `SUM(F${startDataRow}:F${endDataRow})`, result: totBiaya },
    { formula: `E${totRowNum}-F${totRowNum}`, result: totLabaBersih },
    { formula: `IF(C${totRowNum}>0,G${totRowNum}/C${totRowNum},0)`, result: totMargin },
    "-",
    totStatus,
    { formula: `SUM(K${startDataRow}:K${endDataRow})`, result: totDiLuarModal },
  ]);
  gayaBarisTotal(rowTotal, 11, palet);
  rowTotal.getCell(2).numFmt = FORMAT_ANGKA;
  rowTotal.getCell(2).alignment = { vertical: "middle", horizontal: "right" };
  for (const c of [3, 4, 5, 6, 7]) {
    rowTotal.getCell(c).numFmt = FORMAT_RUPIAH;
    rowTotal.getCell(c).alignment = { vertical: "middle", horizontal: "right" };
  }
  rowTotal.getCell(8).numFmt = FORMAT_PERSEN;
  rowTotal.getCell(8).alignment = { vertical: "middle", horizontal: "right" };
  rowTotal.getCell(9).alignment = { vertical: "middle", horizontal: "center" };
  const totStWarna = warnaStatusExcel(totStatus, palet);
  rowTotal.getCell(10).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: hexKeArgb(totStWarna.latar) },
  };
  rowTotal.getCell(10).font = {
    name: "Calibri",
    size: 11,
    bold: true,
    color: { argb: hexKeArgb(totStWarna.teks) },
  };
  rowTotal.getCell(10).alignment = { vertical: "middle", horizontal: "center" };
  rowTotal.getCell(11).numFmt = FORMAT_RUPIAH;
  rowTotal.getCell(11).alignment = { vertical: "middle", horizontal: "right" };

  // Baris Rata-rata per bulan lengkap
  const completeEndRow = startDataRow + bulanLengkap.length - 1;
  if (bulanLengkap.length > 0 && completeEndRow >= startDataRow) {
    const cnt = bulanLengkap.length;
    const avgTrx = bulanLengkap.reduce((s, x) => s + x.jumlahTransaksi, 0) / cnt;
    const avgOmset = bulanLengkap.reduce((s, x) => s + x.omset, 0) / cnt;
    const avgHpp = bulanLengkap.reduce((s, x) => s + x.hpp, 0) / cnt;
    const avgLabaKotor = avgOmset - avgHpp;
    const avgBiaya = bulanLengkap.reduce((s, x) => s + x.biaya, 0) / cnt;
    const avgDiLuarModal = bulanLengkap.reduce((s, x) => s + x.diLuarModal, 0) / cnt;
    const avgLabaBersih = avgLabaKotor - avgBiaya;
    const avgMargin = avgOmset > 0 ? avgLabaBersih / avgOmset : 0;
    const avgStatus: StatusKeuangan =
      avgLabaBersih > 0 ? "UNTUNG" : avgLabaBersih < 0 ? "RUGI" : "IMPAS";
    const avgRowNum = totRowNum + 1;

    const rowAvg = wsRekap.addRow([
      "Rata-rata per bulan lengkap",
      { formula: `AVERAGE(B${startDataRow}:B${completeEndRow})`, result: avgTrx },
      { formula: `AVERAGE(C${startDataRow}:C${completeEndRow})`, result: avgOmset },
      { formula: `AVERAGE(D${startDataRow}:D${completeEndRow})`, result: avgHpp },
      { formula: `C${avgRowNum}-D${avgRowNum}`, result: avgLabaKotor },
      { formula: `AVERAGE(F${startDataRow}:F${completeEndRow})`, result: avgBiaya },
      { formula: `E${avgRowNum}-F${avgRowNum}`, result: avgLabaBersih },
      { formula: `IF(C${avgRowNum}>0,G${avgRowNum}/C${avgRowNum},0)`, result: avgMargin },
      "-",
      avgStatus,
      { formula: `AVERAGE(K${startDataRow}:K${completeEndRow})`, result: avgDiLuarModal },
    ]);
    gayaBarisData(rowAvg, 11, palet, false);
    rowAvg.getCell(1).font = {
      name: "Calibri",
      size: 10.5,
      bold: true,
      color: { argb: hexKeArgb(palet.teks) },
    };
    rowAvg.getCell(2).numFmt = "0.0";
    rowAvg.getCell(2).alignment = { vertical: "middle", horizontal: "right" };
    for (const c of [3, 4, 5, 6, 7]) {
      rowAvg.getCell(c).numFmt = FORMAT_RUPIAH;
      rowAvg.getCell(c).alignment = { vertical: "middle", horizontal: "right" };
    }
    rowAvg.getCell(8).numFmt = FORMAT_PERSEN;
    rowAvg.getCell(8).alignment = { vertical: "middle", horizontal: "right" };
    rowAvg.getCell(9).alignment = { vertical: "middle", horizontal: "center" };
    const avgStWarna = warnaStatusExcel(avgStatus, palet);
    rowAvg.getCell(10).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: hexKeArgb(avgStWarna.latar) },
    };
    rowAvg.getCell(10).font = {
      name: "Calibri",
      size: 10.5,
      bold: true,
      color: { argb: hexKeArgb(avgStWarna.teks) },
    };
    rowAvg.getCell(10).alignment = { vertical: "middle", horizontal: "center" };
    rowAvg.getCell(11).numFmt = FORMAT_RUPIAH;
    rowAvg.getCell(11).alignment = { vertical: "middle", horizontal: "right" };
  } else {
    const rowAvg = wsRekap.addRow([
      "Rata-rata per bulan lengkap",
      "-",
      "-",
      "-",
      "-",
      "-",
      "-",
      "-",
      "-",
      "-",
      "-",
    ]);
    gayaBarisData(rowAvg, 11, palet, false);
    rowAvg.getCell(1).font = {
      name: "Calibri",
      size: 10.5,
      bold: true,
      color: { argb: hexKeArgb(palet.teks) },
    };
    for (let c = 2; c <= 11; c++) {
      rowAvg.getCell(c).alignment = { vertical: "middle", horizontal: "center" };
    }
  }

  // Baris highlight bulan terbaik & terendah
  const adaBulanDenganOmset = rekap.some((x) => x.omset > 0);
  const bulanOmsetTertinggi = adaBulanDenganOmset
    ? rekap.reduce((best, cur) => (cur.omset > best.omset ? cur : best), rekap[0])
    : null;

  const bulanLabaTertinggi =
    rekap.length > 0
      ? rekap.reduce((best, cur) => (cur.labaBersih > best.labaBersih ? cur : best), rekap[0])
      : null;

  const bulanLabaTerendah =
    rekap.length > 0
      ? rekap.reduce((worst, cur) => (cur.labaBersih < worst.labaBersih ? cur : worst), rekap[0])
      : null;

  const barisSorotan: {
    judul: string;
    labelBulan: string;
    colNilai: number;
    nilai: number | null;
  }[] = [
    {
      judul: "Bulan Omset Tertinggi",
      labelBulan: bulanOmsetTertinggi ? bulanOmsetTertinggi.label : "-",
      colNilai: 3,
      nilai: bulanOmsetTertinggi ? bulanOmsetTertinggi.omset : null,
    },
    {
      judul: "Bulan Laba Bersih Tertinggi",
      labelBulan: bulanLabaTertinggi ? bulanLabaTertinggi.label : "-",
      colNilai: 7,
      nilai: bulanLabaTertinggi ? bulanLabaTertinggi.labaBersih : null,
    },
    {
      judul: "Bulan Laba Bersih Terendah",
      labelBulan: bulanLabaTerendah ? bulanLabaTerendah.label : "-",
      colNilai: 7,
      nilai: bulanLabaTerendah ? bulanLabaTerendah.labaBersih : null,
    },
  ];

  barisSorotan.forEach((s, idx) => {
    const cells: (string | number)[] = Array(11).fill("");
    cells[0] = s.judul;
    cells[1] = s.labelBulan;
    cells[s.colNilai - 1] = s.nilai !== null ? s.nilai : "-";
    const row = wsRekap.addRow(cells);
    gayaBarisData(row, 11, palet, idx % 2 === 1);
    row.getCell(1).font = {
      name: "Calibri",
      size: 10.5,
      bold: true,
      color: { argb: hexKeArgb(palet.teks) },
    };
    if (s.nilai !== null) {
      row.getCell(s.colNilai).numFmt = FORMAT_RUPIAH;
      row.getCell(s.colNilai).alignment = { vertical: "middle", horizontal: "right" };
      row.getCell(s.colNilai).font = {
        name: "Calibri",
        size: 10.5,
        bold: true,
        color: {
          argb: hexKeArgb(s.nilai < 0 ? palet.merahTurun : palet.aksenGelap),
        },
      };
    } else {
      row.getCell(s.colNilai).alignment = { vertical: "middle", horizontal: "center" };
    }
  });

  aturLebarKolom(wsRekap, {
    1: 27,
    2: 14,
    3: 18,
    4: 18,
    5: 18,
    6: 18,
    7: 18,
    8: 15,
    9: 24,
    10: 12,
    11: 20,
  });
  aturCetakA4(wsRekap, "landscape", headerRekapRowNum, 11, true, false);

  // 2. Lembar Info
  const wsInfo = wb.addWorksheet("Info");
  const kop = wsInfo.addRow([(toko.nama || "Warung Depan Rumah").toUpperCase()]);
  kop.getCell(1).font = {
    name: "Calibri",
    size: 15,
    bold: true,
    color: { argb: hexKeArgb(palet.aksenGelap) },
  };
  const sub = wsInfo.addRow(["Backup Lengkap"]);
  sub.getCell(1).font = {
    name: "Calibri",
    size: 12,
    bold: true,
    color: { argb: hexKeArgb(palet.aksen) },
  };
  const dibuat = wsInfo.addRow(["Dibuat pada (WITA):", sekarangExcelWita()]);
  dibuat.getCell(2).numFmt = FORMAT_WAKTU;

  wsInfo.addRow([]);
  const hdrInfo = wsInfo.addRow(["Lembar", "Jumlah Baris"]);
  gayaBarisHeader(hdrInfo, 2, palet);
  Object.entries(jumlah).forEach(([lembar, cnt], idx) => {
    const row = wsInfo.addRow([lembar, cnt]);
    gayaBarisData(row, 2, palet, idx % 2 === 1);
    row.getCell(2).numFmt = FORMAT_ANGKA;
    row.getCell(2).alignment = { vertical: "middle", horizontal: "right" };
  });

  wsInfo.addRow([]);
  const warnRow = wsInfo.addRow([
    "File ini berisi data pelanggan, gaji, dan keuangan. Simpan di tempat pribadi dan jangan dibagikan.",
  ]);
  warnRow.getCell(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: hexKeArgb(palet.peringatanLatar) },
  };
  warnRow.getCell(1).font = {
    name: "Calibri",
    size: 10.5,
    bold: true,
    color: { argb: hexKeArgb(palet.peringatanTeks) },
  };
  aturLebarKolom(wsInfo, { 1: 32, 2: 20 });
  aturCetakA4(wsInfo, "portrait");

  // 2. Lembar Pesanan
  const wsPesanan = wb.addWorksheet("Pesanan");
  const hdrPesanan = wsPesanan.addRow([
    "Kode",
    "Nomor Bulan",
    "Tanggal dan Jam WITA",
    "Nama Pelanggan",
    "Telepon",
    "Catatan",
    "Metode Bayar",
    "Status",
    "Lunas",
    "Total",
    "Jumlah Item",
    "Bukti Bayar URL",
  ]);
  gayaBarisHeader(hdrPesanan, 12, palet);

  data.orders.forEach((o, idx) => {
    const tgl = tanggalExcelWita(o.created_at, true);
    const totalQty = o.items.reduce((s, it) => s + it.qty, 0);
    const row = wsPesanan.addRow([
      o.kode_pesanan,
      o.nomor_bulan ?? "",
      tgl ?? o.created_at,
      o.customer_name,
      o.phone ?? "",
      o.note ?? "",
      o.payment_method ?? "",
      o.status,
      o.paid ? "Ya" : "Tidak",
      o.total,
      totalQty,
      o.bukti_bayar ?? "",
    ]);
    gayaBarisData(row, 12, palet, idx % 2 === 1);
    if (typeof o.nomor_bulan === "number") {
      row.getCell(2).numFmt = FORMAT_ANGKA;
      row.getCell(2).alignment = { vertical: "middle", horizontal: "center" };
    }
    if (tgl) row.getCell(3).numFmt = FORMAT_WAKTU;
    row.getCell(10).numFmt = FORMAT_RUPIAH;
    row.getCell(10).alignment = { vertical: "middle", horizontal: "right" };
    row.getCell(11).numFmt = FORMAT_ANGKA;
    row.getCell(11).alignment = { vertical: "middle", horizontal: "right" };
  });

  aturLebarKolom(wsPesanan, { 1: 16, 2: 14, 3: 19, 4: 22, 10: 16, 11: 13 });
  aturCetakA4(wsPesanan, "landscape", 1, 12, true, true);

  // 3. Lembar Item Pesanan
  const wsItem = wb.addWorksheet("Item Pesanan");
  const hdrItem = wsItem.addRow([
    "Kode Pesanan",
    "Tanggal",
    "Id Menu",
    "Menu",
    "Qty",
    "Harga Satuan",
    "Subtotal",
    "Modal Satuan",
    "HPP",
  ]);
  gayaBarisHeader(hdrItem, 9, palet);

  let itemIdx = 0;
  for (const o of data.orders) {
    const tgl = tanggalExcelWita(o.created_at, false);
    for (const it of o.items) {
      const modalOrder = data.orderModal[o.id]?.[String(it.id)];
      const modalSatuan =
        modalOrder !== null && modalOrder !== undefined
          ? modalOrder
          : it.modal !== null && it.modal !== undefined
            ? it.modal
            : null;
      const subtotal = it.qty * it.price;
      const hppBaris = modalSatuan !== null ? it.qty * modalSatuan : null;

      const row = wsItem.addRow([
        o.kode_pesanan,
        tgl ?? o.created_at,
        it.id,
        it.name,
        it.qty,
        it.price,
        subtotal,
        modalSatuan ?? "",
        hppBaris ?? "",
      ]);
      gayaBarisData(row, 9, palet, itemIdx % 2 === 1);
      if (tgl) row.getCell(2).numFmt = FORMAT_TANGGAL;
      row.getCell(3).numFmt = FORMAT_ANGKA;
      row.getCell(5).numFmt = FORMAT_ANGKA;
      row.getCell(5).alignment = { vertical: "middle", horizontal: "right" };
      row.getCell(6).numFmt = FORMAT_RUPIAH;
      row.getCell(6).alignment = { vertical: "middle", horizontal: "right" };
      row.getCell(7).numFmt = FORMAT_RUPIAH;
      row.getCell(7).alignment = { vertical: "middle", horizontal: "right" };
      if (modalSatuan !== null) {
        row.getCell(8).numFmt = FORMAT_RUPIAH;
        row.getCell(8).alignment = { vertical: "middle", horizontal: "right" };
      }
      if (hppBaris !== null) {
        row.getCell(9).numFmt = FORMAT_RUPIAH;
        row.getCell(9).alignment = { vertical: "middle", horizontal: "right" };
      }
      itemIdx += 1;
    }
  }

  aturLebarKolom(wsItem, { 1: 16, 2: 14, 4: 26, 6: 15, 7: 16, 8: 15, 9: 16 });
  aturCetakA4(wsItem, "landscape", 1, 9, true, true);

  // 4. Lembar Menu
  const wsMenu = wb.addWorksheet("Menu");
  const hdrMenu = wsMenu.addRow([
    "Id",
    "Nama",
    "Kategori",
    "Harga",
    "Modal",
    "Stok",
    "Status",
    "Rekomendasi",
    "Foto URL",
    "Dibuat",
    "Diubah",
  ]);
  gayaBarisHeader(hdrMenu, 11, palet);

  data.menu.forEach((m, idx) => {
    const modal = data.menuModal[m.id];
    const dibuatTgl = tanggalExcelWita(m.created_at, true);
    const diubahTgl = tanggalExcelWita(m.updated_at, true);
    const row = wsMenu.addRow([
      m.id,
      m.nama,
      m.kategori ?? "",
      m.harga,
      modal !== undefined ? modal : "",
      m.stok !== null ? m.stok : "",
      m.status,
      m.rekomendasi ? "Ya" : "Tidak",
      m.foto ?? "",
      dibuatTgl ?? m.created_at,
      diubahTgl ?? m.updated_at,
    ]);
    gayaBarisData(row, 11, palet, idx % 2 === 1);
    row.getCell(1).numFmt = FORMAT_ANGKA;
    row.getCell(4).numFmt = FORMAT_RUPIAH;
    row.getCell(4).alignment = { vertical: "middle", horizontal: "right" };
    if (modal !== undefined) {
      row.getCell(5).numFmt = FORMAT_RUPIAH;
      row.getCell(5).alignment = { vertical: "middle", horizontal: "right" };
    }
    if (m.stok !== null) {
      row.getCell(6).numFmt = FORMAT_ANGKA;
      row.getCell(6).alignment = { vertical: "middle", horizontal: "right" };
    }
    if (dibuatTgl) row.getCell(10).numFmt = FORMAT_WAKTU;
    if (diubahTgl) row.getCell(11).numFmt = FORMAT_WAKTU;
  });

  aturLebarKolom(wsMenu, { 2: 26, 3: 16, 4: 15, 5: 15, 10: 19, 11: 19 });
  aturCetakA4(wsMenu, "landscape", 1, 11, true, true);

  // 5. Lembar Pengeluaran
  const wsExp = wb.addWorksheet("Pengeluaran");
  const hdrExp = wsExp.addRow([
    "Id",
    "Tanggal",
    "Kategori",
    "Keterangan",
    "Nominal",
    "Kelompok",
  ]);
  gayaBarisHeader(hdrExp, 6, palet);

  data.expenses.forEach((e, idx) => {
    const tgl = tanggalExcelWita(e.tanggal, false);
    const labelKelompok =
      kelompokKategori(e.kategori) === "di_luar_modal" ? "Di luar modal" : "Operasional";
    const row = wsExp.addRow([
      e.id,
      tgl ?? e.tanggal,
      e.kategori,
      e.keterangan ?? "",
      e.nominal,
      labelKelompok,
    ]);
    gayaBarisData(row, 6, palet, idx % 2 === 1);
    row.getCell(1).numFmt = FORMAT_ANGKA;
    if (tgl) row.getCell(2).numFmt = FORMAT_TANGGAL;
    row.getCell(5).numFmt = FORMAT_RUPIAH;
    row.getCell(5).alignment = { vertical: "middle", horizontal: "right" };
    row.getCell(6).alignment = { vertical: "middle", horizontal: "center" };
  });

  aturLebarKolom(wsExp, { 2: 14, 3: 22, 4: 30, 5: 16, 6: 16 });
  aturCetakA4(wsExp, "landscape", 1, 6, true, true);

  // 6. Lembar Gaji
  const wsGaji = wb.addWorksheet("Gaji");
  const hdrGaji = wsGaji.addRow(["Id", "Nama", "Nominal", "Sudah Dibayar", "Tanggal Bayar"]);
  gayaBarisHeader(hdrGaji, 5, palet);

  data.salaries.forEach((s, idx) => {
    const tgl = s.tanggal_bayar ? tanggalExcelWita(s.tanggal_bayar, true) : null;
    const row = wsGaji.addRow([
      s.id,
      s.nama,
      s.nominal,
      s.sudah_dibayar ? "Ya" : "Tidak",
      tgl ?? (s.tanggal_bayar || ""),
    ]);
    gayaBarisData(row, 5, palet, idx % 2 === 1);
    row.getCell(1).numFmt = FORMAT_ANGKA;
    row.getCell(3).numFmt = FORMAT_RUPIAH;
    row.getCell(3).alignment = { vertical: "middle", horizontal: "right" };
    if (tgl) row.getCell(5).numFmt = FORMAT_WAKTU;
  });

  aturLebarKolom(wsGaji, { 2: 24, 3: 16, 4: 15, 5: 19 });
  aturCetakA4(wsGaji, "portrait", 1, 5, true, true);

  // 7. Lembar Absensi
  const wsAbsen = wb.addWorksheet("Absensi");
  const hdrAbsen = wsAbsen.addRow([
    "Tanggal",
    "Nama Staf",
    "Peran",
    "Jam Masuk WITA",
    "Jam Pulang WITA",
    "Catatan",
  ]);
  gayaBarisHeader(hdrAbsen, 6, palet);

  data.absensi.forEach((a, idx) => {
    const staf = stafMap[a.user_id];
    const tgl = tanggalExcelWita(a.tanggal, false);
    const row = wsAbsen.addRow([
      tgl ?? a.tanggal,
      staf?.nama ?? a.user_id,
      staf?.role ?? "",
      a.jam_masuk ? formatJamMenitWita(a.jam_masuk) : "-",
      a.jam_pulang ? formatJamMenitWita(a.jam_pulang) : "-",
      a.catatan ?? "",
    ]);
    gayaBarisData(row, 6, palet, idx % 2 === 1);
    if (tgl) row.getCell(1).numFmt = FORMAT_TANGGAL;
    row.getCell(4).alignment = { vertical: "middle", horizontal: "center" };
    row.getCell(5).alignment = { vertical: "middle", horizontal: "center" };
  });

  aturLebarKolom(wsAbsen, { 1: 14, 2: 22, 3: 12, 4: 16, 5: 16, 6: 26 });
  aturCetakA4(wsAbsen, "landscape", 1, 6, true, true);

  // 8. Lembar Pengaturan
  const wsSet = wb.addWorksheet("Pengaturan");
  const hdrSet = wsSet.addRow(["Kunci", "Nilai"]);
  gayaBarisHeader(hdrSet, 2, palet);

  data.settings.forEach((s, idx) => {
    const row = wsSet.addRow([s.key, s.value ?? ""]);
    gayaBarisData(row, 2, palet, idx % 2 === 1);
  });

  aturLebarKolom(wsSet, { 1: 28, 2: 36 });
  aturCetakA4(wsSet, "portrait", 1, 2, true, false);

  // 9. Lembar Staf
  const wsStaf = wb.addWorksheet("Staf");
  const hdrStaf = wsStaf.addRow(["Nama", "Peran"]);
  gayaBarisHeader(hdrStaf, 2, palet);

  data.staf.forEach((s, idx) => {
    const row = wsStaf.addRow([s.nama, s.role]);
    gayaBarisData(row, 2, palet, idx % 2 === 1);
  });

  aturLebarKolom(wsStaf, { 1: 26, 2: 14 });
  aturCetakA4(wsStaf, "portrait", 1, 2, true, false);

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
  return {
    blob: new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    jumlah,
  };
}
