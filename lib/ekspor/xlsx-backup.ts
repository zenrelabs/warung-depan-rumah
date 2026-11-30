import { formatJamMenitWita } from "@/lib/laporan";
import type { DataBackup } from "@/lib/ekspor/ambil-data";
import {
  FORMAT_ANGKA,
  FORMAT_RUPIAH,
  FORMAT_TANGGAL,
  FORMAT_WAKTU,
  aturCetakA4,
  aturLebarKolom,
  gayaBarisData,
  gayaBarisHeader,
  hexKeArgb,
  paletDariTema,
  sekarangExcelWita,
  tanggalExcelWita,
} from "@/lib/ekspor/palet";
import type { InfoToko } from "@/lib/ekspor/xlsx-laporan";

export async function buatXlsxBackupLengkap(
  data: DataBackup,
  toko: InfoToko,
  themeColor?: string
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

  const jumlah: Record<string, number> = {
    Pesanan: data.orders.length,
    "Item Pesanan": jumlahItemPesanan,
    Menu: data.menu.length,
    Pengeluaran: data.expenses.length,
    Gaji: data.salaries.length,
    Absensi: data.absensi.length,
    Pengaturan: data.settings.length,
    Staf: data.staf.length,
  };

  // 1. Lembar Info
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
  const hdrExp = wsExp.addRow(["Id", "Tanggal", "Kategori", "Keterangan", "Nominal"]);
  gayaBarisHeader(hdrExp, 5, palet);

  data.expenses.forEach((e, idx) => {
    const tgl = tanggalExcelWita(e.tanggal, false);
    const row = wsExp.addRow([
      e.id,
      tgl ?? e.tanggal,
      e.kategori,
      e.keterangan ?? "",
      e.nominal,
    ]);
    gayaBarisData(row, 5, palet, idx % 2 === 1);
    row.getCell(1).numFmt = FORMAT_ANGKA;
    if (tgl) row.getCell(2).numFmt = FORMAT_TANGGAL;
    row.getCell(5).numFmt = FORMAT_RUPIAH;
    row.getCell(5).alignment = { vertical: "middle", horizontal: "right" };
  });

  aturLebarKolom(wsExp, { 2: 14, 3: 22, 4: 30, 5: 16 });
  aturCetakA4(wsExp, "portrait", 1, 5, true, true);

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
