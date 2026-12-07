import {
  Document,
  Image,
  Page,
  Polygon,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import { toWita } from "@/lib/laporan";
import type { RingkasanBulanan, StatusKeuangan } from "@/lib/ringkasan";
import type { KesimpulanBulanan } from "@/lib/ekspor/kesimpulan";
import { formatRupiah } from "@/lib/ekspor/kesimpulan";
import type { PaletLengkap } from "@/lib/ekspor/palet";
import { bersihkanTeks, potongTeks } from "@/lib/ekspor/teks";
import type { InfoToko } from "@/lib/ekspor/xlsx-laporan";
import {
  BarChartPdf,
  DonutPdf,
  HBarPdf,
  formatSumbuSingkat,
} from "@/components/ekspor/pdf/ChartsPdf";

export type LaporanPdfProps = {
  r: RingkasanBulanan;
  toko: InfoToko;
  logoDataUrl: string | null;
  palet: PaletLengkap;
  kesimpulan: KesimpulanBulanan;
  dibuat: string;
};

const BULAN_SINGKAT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

const WARNA_SEGMEN = [
  "#2F5233",
  "#2A5C8A",
  "#9A2F3B",
  "#B5811E",
  "#6A4E8C",
  "#7A5236",
];

function formatPersen(nilai: number): string {
  const aman = Number.isFinite(nilai) ? nilai : 0;
  return `${aman.toFixed(1).replace(".", ",")}%`;
}

function formatTanggalPendekWita(iso: string): string {
  const w = toWita(iso);
  const bln = BULAN_SINGKAT[w.bulan - 1] ?? "";
  return `${String(w.tanggal).padStart(2, "0")} ${bln} ${w.tahun}`;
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

function IndikatorTren({
  persen,
  palet,
}: {
  persen: number | null;
  palet: PaletLengkap;
}) {
  if (persen === null || !Number.isFinite(persen)) {
    return (
      <Text style={{ fontSize: 6.5, color: palet.teksLembut, marginTop: 2 }}>
        -
      </Text>
    );
  }
  if (persen === 0) {
    return (
      <Text style={{ fontSize: 6.5, color: palet.teksLembut, marginTop: 2 }}>
        0% vs bulan lalu
      </Text>
    );
  }
  const naik = persen > 0;
  const warna = naik ? palet.hijauNaik : palet.merahTurun;
  const titik = naik ? "3.5,0 7,6 0,6" : "0,0 7,0 3.5,6";
  const label = `${naik ? "+" : "-"}${Math.abs(Math.round(persen))}% vs bulan lalu`;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 3, marginTop: 2 }}>
      <SvgTriangle points={titik} fill={warna} />
      <Text style={{ fontSize: 6.5, color: warna, fontFamily: "Helvetica-Bold" }}>
        {label}
      </Text>
    </View>
  );
}

import { Svg } from "@react-pdf/renderer";

function SvgTriangle({ points, fill }: { points: string; fill: string }) {
  return (
    <Svg width={6} height={5} viewBox="0 0 7 6">
      <Polygon points={points} fill={fill} />
    </Svg>
  );
}

export default function LaporanPdf({
  r,
  toko,
  logoDataUrl,
  palet,
  kesimpulan,
  dibuat,
}: LaporanPdfProps) {
  const namaToko = bersihkanTeks(toko.nama) || "Warung Depan Rumah";
  const namaTokoKop = potongTeks(namaToko, 34);
  const inisial = namaToko.slice(0, 1).toUpperCase() || "W";
  const alamatBersih = toko.alamat ? potongTeks(toko.alamat, 58) : "";
  const kontakBagian = [
    toko.telepon ? `Telp: ${bersihkanTeks(toko.telepon)}` : "",
    toko.instagram ? `IG: ${bersihkanTeks(toko.instagram)}` : "",
  ]
    .filter(Boolean)
    .join(" | ");
  const periodeLabel = bersihkanTeks(r.label);
  const dibuatBersih = bersihkanTeks(dibuat);
  const statusInfo = warnaStatus(kesimpulan.status, palet);

  const persenLabaBersih =
    r.bulanLalu && r.bulanLalu.labaBersih !== 0
      ? Math.round(
          ((r.labaBersih - r.bulanLalu.labaBersih) / Math.abs(r.bulanLalu.labaBersih)) *
            100
        )
      : null;

  const persenTransaksi =
    r.bulanLalu && r.bulanLalu.jumlahTransaksi > 0
      ? Math.round(
          ((r.jumlahTransaksi - r.bulanLalu.jumlahTransaksi) /
            r.bulanLalu.jumlahTransaksi) *
            100
        )
      : null;

  const dataHarian = r.omsetHarian.map((item) => ({
    label: String(item.tanggal),
    value: item.omset,
    highlight: r.hariTerbaik?.tanggal === item.tanggal,
  }));

  const tampilTren = r.tren.length >= 2;
  const dataTren = r.tren.map((t) => ({
    label: bersihkanTeks(t.label),
    value: t.omset,
    value2: t.labaBersih,
  }));

  const segmenMetode = r.metodeBayar.map((m, idx) => ({
    label: bersihkanTeks(m.label),
    value: m.total,
    persen: m.persen,
    color: WARNA_SEGMEN[idx % WARNA_SEGMEN.length],
  }));

  const segmenPengeluaran = r.pengeluaranKategori.map((k, idx) => ({
    label: bersihkanTeks(k.label),
    value: k.total,
    persen: k.persen,
    color: WARNA_SEGMEN[idx % WARNA_SEGMEN.length],
  }));

  const top5Menu = r.menuTerjual.slice(0, 5).map((m) => ({
    label: bersihkanTeks(m.nama),
    qty: m.qty,
    value: m.omset,
  }));

  const adaHalaman2 = r.pengeluaranRinci.length > 10;

  let totalRinciOperasional = 0;
  let totalRinciDiLuarModal = 0;
  for (const item of r.pengeluaranRinci) {
    if (item.kelompok === "di_luar_modal") {
      totalRinciDiLuarModal += item.nominal;
    } else {
      totalRinciOperasional += item.nominal;
    }
  }
  const totalRinciSemua = totalRinciOperasional + totalRinciDiLuarModal;

  const styles = StyleSheet.create({
    page: {
      paddingTop: 26,
      paddingRight: 32,
      paddingBottom: 38,
      paddingLeft: 32,
      fontFamily: "Helvetica",
      fontSize: 8.5,
      color: palet.teks,
      backgroundColor: palet.putih,
    },
    kopRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 6,
      gap: 10,
    },
    kopKiri: {
      flexDirection: "row",
      alignItems: "center",
      gap: 9,
      flex: 1,
    },
    logoImg: {
      width: 42,
      height: 42,
      objectFit: "contain",
    },
    logoInisialBox: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: palet.aksen,
      alignItems: "center",
      justifyContent: "center",
    },
    logoInisialText: {
      fontSize: 18,
      fontFamily: "Helvetica-Bold",
      color: palet.putih,
    },
    tokoNama: {
      fontSize: 13.5,
      fontFamily: "Helvetica-Bold",
      color: palet.aksenGelap,
    },
    tokoDetail: {
      fontSize: 7.2,
      color: palet.teksLembut,
      marginTop: 1.5,
    },
    kopKanan: {
      alignItems: "flex-end",
    },
    kopTag: {
      fontSize: 7.5,
      fontFamily: "Helvetica-Bold",
      letterSpacing: 1.1,
      color: palet.aksen,
    },
    kopPeriode: {
      fontSize: 12.5,
      fontFamily: "Helvetica-Bold",
      color: palet.aksenGelap,
      marginTop: 1.5,
    },
    kopDicetak: {
      fontSize: 6.8,
      color: palet.teksLembut,
      marginTop: 2,
    },
    garisKop: {
      height: 2,
      backgroundColor: palet.aksen,
      marginBottom: 8,
    },
    kotakKesimpulan: {
      flexDirection: "row",
      backgroundColor: statusInfo.latar,
      borderRadius: 4,
      marginBottom: 8,
      overflow: "hidden",
    },
    bilahStatus: {
      width: 4,
      backgroundColor: statusInfo.utama,
    },
    isiKesimpulan: {
      flex: 1,
      paddingVertical: 6.5,
      paddingHorizontal: 9,
    },
    barisBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      marginBottom: 3,
    },
    lencanaStatus: {
      backgroundColor: statusInfo.utama,
      paddingHorizontal: 6,
      paddingVertical: 1.5,
      borderRadius: 3,
    },
    lencanaTeks: {
      fontSize: 6.8,
      fontFamily: "Helvetica-Bold",
      color: palet.putih,
      letterSpacing: 0.6,
    },
    judulKesimpulan: {
      fontSize: 7.5,
      fontFamily: "Helvetica-Bold",
      color: palet.teks,
    },
    kalimatKesimpulan: {
      fontSize: 7.8,
      lineHeight: 1.35,
      color: palet.teks,
    },
    barisKartu: {
      flexDirection: "row",
      gap: 7,
      marginBottom: 8,
    },
    kartuAngka: {
      flex: 1,
      borderWidth: 0.8,
      borderColor: palet.garis,
      borderRadius: 4,
      paddingVertical: 6,
      paddingHorizontal: 7.5,
      backgroundColor: palet.putih,
    },
    kartuLabel: {
      fontSize: 6.3,
      fontFamily: "Helvetica-Bold",
      color: palet.teksLembut,
      letterSpacing: 0.4,
    },
    kartuNilai: {
      fontSize: 11,
      fontFamily: "Helvetica-Bold",
      color: palet.aksenGelap,
      marginTop: 2.5,
    },
    duaKolom: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 8,
    },
    panel: {
      flex: 1,
      borderWidth: 0.8,
      borderColor: palet.garis,
      borderRadius: 4,
      padding: 7.5,
    },
    panelJudul: {
      fontSize: 8.2,
      fontFamily: "Helvetica-Bold",
      color: palet.aksenGelap,
      marginBottom: 4.5,
    },
    tabelRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingVertical: 2.6,
    },
    tabelRowGarisAtas: {
      borderTopWidth: 0.8,
      borderTopColor: palet.garis,
      marginTop: 1.5,
      paddingTop: 3.2,
    },
    tabelLabel: {
      fontSize: 7.4,
      color: palet.teks,
    },
    tabelLabelTebal: {
      fontSize: 7.6,
      fontFamily: "Helvetica-Bold",
      color: palet.teks,
    },
    tabelNilai: {
      fontSize: 7.4,
      color: palet.teks,
      textAlign: "right",
    },
    tabelNilaiTebal: {
      fontSize: 7.6,
      fontFamily: "Helvetica-Bold",
      textAlign: "right",
    },
    kartuGrafik: {
      borderWidth: 0.8,
      borderColor: palet.garis,
      borderRadius: 4,
      paddingVertical: 6.5,
      paddingHorizontal: 8.5,
      marginBottom: 8,
    },
    tigaKolom: {
      flexDirection: "row",
      gap: 7,
      marginBottom: 6,
    },
    panelKecil: {
      flex: 1,
      borderWidth: 0.8,
      borderColor: palet.garis,
      borderRadius: 4,
      padding: 7,
    },
    catatanBox: {
      backgroundColor: palet.peringatanLatar,
      borderRadius: 3,
      paddingVertical: 4,
      paddingHorizontal: 7,
    },
    catatanTeks: {
      fontSize: 6.8,
      color: palet.peringatanTeks,
      fontFamily: "Helvetica-Bold",
    },
    footer: {
      position: "absolute",
      bottom: 16,
      left: 32,
      right: 32,
      borderTopWidth: 0.6,
      borderTopColor: palet.garis,
      paddingTop: 4.5,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    footerTeks: {
      fontSize: 6.6,
      color: palet.teksLembut,
    },
    kopMini: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-end",
      borderBottomWidth: 1.5,
      borderBottomColor: palet.aksen,
      paddingBottom: 5,
      marginBottom: 10,
    },
    tabelExpHeader: {
      flexDirection: "row",
      backgroundColor: palet.aksen,
      paddingVertical: 5,
      paddingHorizontal: 6,
    },
    tabelExpHeaderTeks: {
      fontSize: 7.5,
      fontFamily: "Helvetica-Bold",
      color: palet.putih,
    },
    tabelExpRow: {
      flexDirection: "row",
      paddingVertical: 4.2,
      paddingHorizontal: 6,
      borderBottomWidth: 0.5,
      borderBottomColor: palet.garis,
    },
    tabelExpTotal: {
      flexDirection: "row",
      backgroundColor: palet.tint,
      paddingVertical: 5,
      paddingHorizontal: 6,
      borderTopWidth: 1,
      borderTopColor: palet.aksen,
    },
  });

  const footerBlock = (
    <View style={styles.footer} fixed>
      <Text style={styles.footerTeks}>
        {`Laporan dibuat otomatis oleh sistem E-Kasir ${namaTokoKop}`}
      </Text>
      <Text
        style={styles.footerTeks}
        render={({ pageNumber, totalPages }) =>
          `Halaman ${pageNumber} dari ${totalPages}`
        }
      />
    </View>
  );

  return (
    <Document
      title={`Laporan Bulanan ${periodeLabel} - ${namaToko}`}
      author={namaToko}
      subject={`Laporan Keuangan Bulanan ${periodeLabel}`}
    >
      <Page size="A4" style={styles.page}>
        {/* a. Kop */}
        <View style={styles.kopRow} wrap={false}>
          <View style={styles.kopKiri}>
            {logoDataUrl ? (
              <Image src={logoDataUrl} style={styles.logoImg} />
            ) : (
              <View style={styles.logoInisialBox}>
                <Text style={styles.logoInisialText}>{inisial}</Text>
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={styles.tokoNama}>{namaTokoKop}</Text>
              {alamatBersih ? (
                <Text style={styles.tokoDetail}>{alamatBersih}</Text>
              ) : null}
              {kontakBagian ? (
                <Text style={styles.tokoDetail}>{kontakBagian}</Text>
              ) : null}
            </View>
          </View>
          <View style={styles.kopKanan}>
            <Text style={styles.kopTag}>LAPORAN BULANAN</Text>
            <Text style={styles.kopPeriode}>{periodeLabel}</Text>
            <Text style={styles.kopDicetak}>{`Dicetak: ${dibuatBersih}`}</Text>
          </View>
        </View>
        <View style={styles.garisKop} />

        {/* b. Kotak Kesimpulan */}
        <View style={styles.kotakKesimpulan} wrap={false}>
          <View style={styles.bilahStatus} />
          <View style={styles.isiKesimpulan}>
            <View style={styles.barisBadge}>
              <View style={styles.lencanaStatus}>
                <Text style={styles.lencanaTeks}>{kesimpulan.status}</Text>
              </View>
              <Text style={styles.judulKesimpulan}>Ringkasan Kinerja Bulan Ini</Text>
            </View>
            <Text style={styles.kalimatKesimpulan}>{kesimpulan.kalimat}</Text>
          </View>
        </View>

        {/* c. Empat Kartu Angka */}
        <View style={styles.barisKartu} wrap={false}>
          <View style={styles.kartuAngka}>
            <Text style={styles.kartuLabel}>OMSET</Text>
            <Text style={styles.kartuNilai}>{formatRupiah(r.omset)}</Text>
            <IndikatorTren
              persen={r.bulanLalu ? r.bulanLalu.persenOmset : null}
              palet={palet}
            />
          </View>

          <View style={styles.kartuAngka}>
            <Text style={styles.kartuLabel}>LABA KOTOR</Text>
            <Text style={styles.kartuNilai}>{formatRupiah(r.labaKotor)}</Text>
            <Text style={{ fontSize: 6.5, color: palet.teksLembut, marginTop: 2 }}>
              {`Margin ${formatPersen(r.marginKotor)}`}
            </Text>
          </View>

          <View style={styles.kartuAngka}>
            <Text style={styles.kartuLabel}>LABA BERSIH</Text>
            <Text
              style={[
                styles.kartuNilai,
                { color: r.labaBersih < 0 ? palet.merahTurun : palet.aksenGelap },
              ]}
            >
              {formatRupiah(r.labaBersih)}
            </Text>
            <IndikatorTren persen={persenLabaBersih} palet={palet} />
          </View>

          <View style={styles.kartuAngka}>
            <Text style={styles.kartuLabel}>TRANSAKSI</Text>
            <Text style={styles.kartuNilai}>
              {String(r.jumlahTransaksi).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}
            </Text>
            <IndikatorTren persen={persenTransaksi} palet={palet} />
          </View>
        </View>

        {/* d. Dua Kolom: Ringkasan Laba & Statistik */}
        <View style={styles.duaKolom} wrap={false}>
          <View style={styles.panel}>
            <Text style={styles.panelJudul}>Ringkasan Laba</Text>
            <View style={styles.tabelRow}>
              <Text style={styles.tabelLabel}>Omset</Text>
              <Text style={styles.tabelNilai}>{formatRupiah(r.omset)}</Text>
            </View>
            <View style={styles.tabelRow}>
              <Text style={styles.tabelLabel}>HPP (Modal Terjual)</Text>
              <Text style={styles.tabelNilai}>{formatRupiah(r.hpp)}</Text>
            </View>
            <View style={[styles.tabelRow, styles.tabelRowGarisAtas]}>
              <Text style={styles.tabelLabelTebal}>
                {`Laba Kotor (${formatPersen(r.marginKotor)})`}
              </Text>
              <Text style={[styles.tabelNilaiTebal, { color: palet.teks }]}>
                {formatRupiah(r.labaKotor)}
              </Text>
            </View>
            <View style={styles.tabelRow}>
              <Text style={styles.tabelLabel}>Biaya Operasional</Text>
              <Text style={styles.tabelNilai}>{formatRupiah(r.biaya)}</Text>
            </View>
            <View style={[styles.tabelRow, styles.tabelRowGarisAtas]}>
              <Text style={styles.tabelLabelTebal}>
                {`Laba Bersih (${formatPersen(r.marginBersih)})`}
              </Text>
              <Text
                style={[
                  styles.tabelNilaiTebal,
                  { color: r.labaBersih < 0 ? palet.merahTurun : palet.hijauNaik },
                ]}
              >
                {formatRupiah(r.labaBersih)}
              </Text>
            </View>
          </View>

          <View style={styles.panel}>
            <Text style={styles.panelJudul}>Statistik Operasional</Text>
            <View style={styles.tabelRow}>
              <Text style={styles.tabelLabel}>Rata-rata per Pesanan</Text>
              <Text style={styles.tabelNilai}>{formatRupiah(r.rataPerPesanan)}</Text>
            </View>
            <View style={styles.tabelRow}>
              <Text style={styles.tabelLabel}>Rata-rata Pesanan / Hari</Text>
              <Text style={styles.tabelNilai}>
                {`${(Number.isFinite(r.rataPesananPerHari) ? r.rataPesananPerHari : 0)
                  .toFixed(1)
                  .replace(".", ",")}`}
              </Text>
            </View>
            <View style={styles.tabelRow}>
              <Text style={styles.tabelLabel}>Hari Terbaik</Text>
              <Text style={styles.tabelNilai}>
                {r.hariTerbaik
                  ? `Tgl ${r.hariTerbaik.tanggal} (${formatRupiah(r.hariTerbaik.omset)})`
                  : "-"}
              </Text>
            </View>
            <View style={styles.tabelRow}>
              <Text style={styles.tabelLabel}>Jam Tersibuk</Text>
              <Text style={styles.tabelNilai}>
                {r.jamTersibuk
                  ? `${String(r.jamTersibuk.jam).padStart(2, "0")}:00 WITA (${r.jamTersibuk.jumlah} trx)`
                  : "-"}
              </Text>
            </View>
            <View style={styles.tabelRow}>
              <Text style={styles.tabelLabel}>Total Item Pengeluaran</Text>
              <Text style={styles.tabelNilai}>{`${r.pengeluaranRinci.length} item`}</Text>
            </View>
            {r.diLuarModal > 0 && (
              <View style={styles.tabelRow}>
                <Text style={styles.tabelLabel}>Di Luar Modal (info)</Text>
                <Text style={styles.tabelNilai}>{formatRupiah(r.diLuarModal)}</Text>
              </View>
            )}
          </View>
        </View>

        {/* e. Omset Harian */}
        <View style={styles.kartuGrafik} wrap={false}>
          <Text style={styles.panelJudul}>Omset Harian</Text>
          <BarChartPdf
            data={dataHarian}
            width={512}
            height={tampilTren ? 76 : 96}
            colorPrimary={palet.tint}
            colorHighlight={palet.aksen}
            colorNegative={palet.merahTurun}
            textColor={palet.teks}
            mutedColor={palet.teksLembut}
            gridColor={palet.garis}
          />
        </View>

        {/* f. Tren Omset dan Laba Bersih (jika >= 2 bulan) */}
        {tampilTren && (
          <View style={styles.kartuGrafik} wrap={false}>
            <Text style={styles.panelJudul}>Tren Omset dan Laba Bersih</Text>
            <BarChartPdf
              data={dataTren}
              width={512}
              height={66}
              dualSeries
              colorPrimary={palet.aksen}
              colorSecondary={palet.hijauNaik}
              colorNegative={palet.merahTurun}
              textColor={palet.teks}
              mutedColor={palet.teksLembut}
              gridColor={palet.garis}
              legendPrimary="Omset"
              legendSecondary="Laba Bersih"
            />
          </View>
        )}

        {/* g. Tiga Kolom: Metode Bayar, Menu Terlaris Top 5, Pengeluaran per Kategori */}
        <View style={styles.tigaKolom} wrap={false}>
          <View style={styles.panelKecil}>
            <Text style={styles.panelJudul}>Metode Bayar</Text>
            <DonutPdf
              segments={segmenMetode}
              size={66}
              strokeWidth={11}
              centerLabel="Omset"
              centerValue={formatSumbuSingkat(r.omset)}
              textColor={palet.teks}
              mutedColor={palet.teksLembut}
              emptyColor={palet.garis}
            />
          </View>

          <View style={styles.panelKecil}>
            <Text style={styles.panelJudul}>Menu Terlaris (Top 5)</Text>
            <HBarPdf
              items={top5Menu}
              width={154}
              barColor={palet.aksen}
              trackColor={palet.zebra}
              textColor={palet.teks}
              mutedColor={palet.teksLembut}
            />
          </View>

          <View style={styles.panelKecil}>
            <Text style={styles.panelJudul}>Biaya Operasional / Kategori</Text>
            <DonutPdf
              segments={segmenPengeluaran}
              size={66}
              strokeWidth={11}
              centerLabel="Biaya"
              centerValue={formatSumbuSingkat(r.biaya)}
              textColor={palet.teks}
              mutedColor={palet.teksLembut}
              emptyColor={palet.garis}
              emptyText="Tidak ada biaya operasional"
            />
          </View>
        </View>

        {/* h. Catatan Kaki */}
        {kesimpulan.catatan && (
          <View style={styles.catatanBox} wrap={false}>
            <Text style={styles.catatanTeks}>
              {`Catatan: ${bersihkanTeks(kesimpulan.catatan)}`}
            </Text>
          </View>
        )}

        {/* i. Footer Tetap */}
        {footerBlock}
      </Page>

      {/* Halaman 2: hanya jika rincian pengeluaran > 10 baris */}
      {adaHalaman2 && (
        <Page size="A4" style={styles.page}>
          <View style={styles.kopMini} fixed>
            <View>
              <Text style={{ fontSize: 10.5, fontFamily: "Helvetica-Bold", color: palet.aksenGelap }}>
                {namaTokoKop}
              </Text>
              <Text style={{ fontSize: 7, color: palet.teksLembut }}>
                {`Dicetak: ${dibuatBersih}`}
              </Text>
            </View>
            <Text style={{ fontSize: 10, fontFamily: "Helvetica-Bold", color: palet.aksen }}>
              {`Rincian Pengeluaran, ${periodeLabel}`}
            </Text>
          </View>

          <View style={styles.tabelExpHeader} fixed>
            <Text style={[styles.tabelExpHeaderTeks, { width: "16%" }]}>Tanggal</Text>
            <Text style={[styles.tabelExpHeaderTeks, { width: "24%" }]}>Kategori</Text>
            <Text style={[styles.tabelExpHeaderTeks, { width: "40%" }]}>Keterangan</Text>
            <Text style={[styles.tabelExpHeaderTeks, { width: "20%", textAlign: "right" }]}>
              Nominal
            </Text>
          </View>

          {r.pengeluaranRinci.map((item, idx) => {
            const kategoriDasar = potongTeks(item.kategori, 22) || "-";
            const kategoriTampil =
              item.kelompok === "di_luar_modal"
                ? `${kategoriDasar} (di luar modal)`
                : kategoriDasar;
            return (
              <View
                key={`exp-${idx}`}
                style={[
                  styles.tabelExpRow,
                  { backgroundColor: idx % 2 === 1 ? palet.zebra : palet.putih },
                ]}
                wrap={false}
              >
                <Text style={{ width: "16%", fontSize: 7.5, color: palet.teks }}>
                  {formatTanggalPendekWita(item.tanggal)}
                </Text>
                <Text style={{ width: "24%", fontSize: 7.5, color: palet.teks }}>
                  {kategoriTampil}
                </Text>
                <Text style={{ width: "40%", fontSize: 7.5, color: palet.teksLembut }}>
                  {potongTeks(item.keterangan, 42) || "-"}
                </Text>
                <Text
                  style={{
                    width: "20%",
                    fontSize: 7.5,
                    color: palet.teks,
                    textAlign: "right",
                    fontFamily: "Helvetica-Bold",
                  }}
                >
                  {formatRupiah(item.nominal)}
                </Text>
              </View>
            );
          })}

          <View wrap={false}>
            <View style={styles.tabelExpTotal}>
              <Text
                style={{
                  width: "80%",
                  fontSize: 8,
                  fontFamily: "Helvetica-Bold",
                  color: palet.aksenGelap,
                }}
              >
                Total Biaya Operasional
              </Text>
              <Text
                style={{
                  width: "20%",
                  fontSize: 8,
                  fontFamily: "Helvetica-Bold",
                  color: palet.aksenGelap,
                  textAlign: "right",
                }}
              >
                {formatRupiah(totalRinciOperasional)}
              </Text>
            </View>
            <View style={styles.tabelExpTotal}>
              <Text
                style={{
                  width: "80%",
                  fontSize: 8,
                  fontFamily: "Helvetica-Bold",
                  color: palet.aksenGelap,
                }}
              >
                Total Di Luar Modal
              </Text>
              <Text
                style={{
                  width: "20%",
                  fontSize: 8,
                  fontFamily: "Helvetica-Bold",
                  color: palet.aksenGelap,
                  textAlign: "right",
                }}
              >
                {formatRupiah(totalRinciDiLuarModal)}
              </Text>
            </View>
            <View style={styles.tabelExpTotal}>
              <Text
                style={{
                  width: "80%",
                  fontSize: 8,
                  fontFamily: "Helvetica-Bold",
                  color: palet.aksenGelap,
                }}
              >
                Total Semua Pengeluaran
              </Text>
              <Text
                style={{
                  width: "20%",
                  fontSize: 8,
                  fontFamily: "Helvetica-Bold",
                  color: palet.aksenGelap,
                  textAlign: "right",
                }}
              >
                {formatRupiah(totalRinciSemua)}
              </Text>
            </View>
          </View>

          {footerBlock}
        </Page>
      )}
    </Document>
  );
}
