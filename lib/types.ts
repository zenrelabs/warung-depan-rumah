export type MenuItem = {
  id: number;
  nama: string;
  kategori: string | null;
  harga: number;
  harga_modal?: number | null;
  deskripsi: string | null;
  status: "tersedia" | "habis";
  rekomendasi: boolean;
  foto: string | null;
  stok: number | null;
  created_at: string;
  updated_at: string;
};

export type OrderItem = {
  id: number;
  name: string;
  qty: number;
  price: number;
  modal?: number | null;
};

export type Order = {
  id: number;
  kode_pesanan: string;
  token_pesanan?: string;
  periode?: string;
  nomor_bulan?: number;
  customer_name: string;
  phone: string | null;
  note: string | null;
  items: OrderItem[];
  total: number;
  payment_method: string | null;
  paid: boolean;
  status: "Diproses" | "Selesai" | "Dibatalkan";
  bukti_bayar: string | null;
  invoice_url: string | null;
  created_at: string;
};

export type AdminProfile = {
  id: string;
  nama: string;
  role: "admin" | "super" | "kasir";
  created_at: string;
};

export type Expense = {
  id: number;
  kategori: string;
  nominal: number;
  keterangan: string | null;
  tanggal: string;
  created_at?: string;
  created_by?: string | null;
  updated_at?: string | null;
  updated_by?: string | null;
};

export type Salary = {
  id: number;
  nama: string;
  nominal: number;
  sudah_dibayar: boolean;
  tanggal_bayar: string | null;
};

export type Settings = {
  StoreOpen?: string;
  StoreName?: string;
  StoreAddress?: string;
  StorePhone?: string;
  StoreIG?: string;
  StoreLogoUrl?: string;
  ThemeColor?: string;
  AllowOrderOutsideHours?: string;
  AbsenHariKerja?: string;
  AbsenJamMulai?: string;
  AbsenToleransiMenit?: string;
};

export type Absensi = {
  id: number;
  user_id: string;
  tanggal: string;
  jam_masuk: string;
  jam_pulang: string | null;
  catatan: string | null;
};

export type MenuModalMap = Record<number, number>;
export type OrderModalMap = Record<number, Record<string, number>>;

export type JenisBackupLog =
  | "backup_lengkap"
  | "laporan_xlsx"
  | "laporan_pdf"
  | "laporan_png";

export type BackupLog = {
  id: number;
  waktu: string;
  jenis: JenisBackupLog;
  keterangan: string | null;
  dibuat_oleh: string | null;
};