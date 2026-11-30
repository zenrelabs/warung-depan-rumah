import { createClient as createBrowserClient } from "@/lib/supabase/client";
import type {
  Absensi,
  Expense,
  MenuItem,
  MenuModalMap,
  Order,
  OrderModalMap,
  Salary,
} from "@/lib/types";

export const ORDER_COLUMNS_NO_TOKEN =
  "id, kode_pesanan, periode, nomor_bulan, customer_name, phone, note, items, total, payment_method, paid, status, bukti_bayar, invoice_url, created_at";

type OrderClause = {
  kolom: string;
  ascending: boolean;
};

export async function ambilSemuaBaris<T>(
  tabel: string,
  kolom: string,
  urutan: OrderClause[]
): Promise<T[]> {
  const supabase = createBrowserClient();
  const hasil: T[] = [];
  const ukuranHalaman = 1000;
  let dari = 0;

  while (true) {
    let query = supabase.from(tabel).select(kolom);
    for (const u of urutan) {
      query = query.order(u.kolom, { ascending: u.ascending });
    }
    const { data, error } = await query.range(dari, dari + ukuranHalaman - 1);
    if (error) throw error;
    if (!data || data.length === 0) break;
    hasil.push(...(data as T[]));
    if (data.length < ukuranHalaman) break;
    dari += ukuranHalaman;
  }

  return hasil;
}

export type DataBackup = {
  orders: Order[];
  orderModal: OrderModalMap;
  menu: MenuItem[];
  menuModal: MenuModalMap;
  expenses: Expense[];
  salaries: Salary[];
  absensi: Absensi[];
  settings: { key: string; value: string | null }[];
  staf: { id: string; nama: string; role: string }[];
};

export async function ambilDataBackup(): Promise<DataBackup> {
  const [
    orders,
    orderModalRows,
    menu,
    menuModalRows,
    expenses,
    salaries,
    absensi,
    settings,
    staf,
  ] = await Promise.all([
    ambilSemuaBaris<Order>("orders", ORDER_COLUMNS_NO_TOKEN, [
      { kolom: "created_at", ascending: false },
      { kolom: "id", ascending: false },
    ]),
    ambilSemuaBaris<{ order_id: number; modal_per_item: Record<string, number> | null }>(
      "order_modal",
      "order_id, modal_per_item",
      [{ kolom: "order_id", ascending: true }]
    ),
    ambilSemuaBaris<MenuItem>("menu", "*", [{ kolom: "id", ascending: true }]),
    ambilSemuaBaris<{ menu_id: number; harga_modal: number | null }>(
      "menu_modal",
      "menu_id, harga_modal",
      [{ kolom: "menu_id", ascending: true }]
    ),
    ambilSemuaBaris<Expense>("expenses", "*", [
      { kolom: "tanggal", ascending: false },
      { kolom: "id", ascending: false },
    ]),
    ambilSemuaBaris<Salary>("salaries", "*", [{ kolom: "id", ascending: true }]),
    ambilSemuaBaris<Absensi>("absensi", "*", [
      { kolom: "tanggal", ascending: false },
      { kolom: "id", ascending: false },
    ]),
    ambilSemuaBaris<{ key: string; value: string | null }>(
      "settings",
      "key, value",
      [{ kolom: "key", ascending: true }]
    ),
    ambilSemuaBaris<{ id: string; nama: string; role: string }>(
      "admin_profiles",
      "id, nama, role",
      [{ kolom: "id", ascending: true }]
    ),
  ]);

  const orderModal: OrderModalMap = {};
  for (const row of orderModalRows) {
    if (row.modal_per_item && typeof row.modal_per_item === "object") {
      orderModal[Number(row.order_id)] = row.modal_per_item;
    }
  }

  const menuModal: MenuModalMap = {};
  for (const row of menuModalRows) {
    if (row.harga_modal !== null && row.harga_modal !== undefined) {
      menuModal[Number(row.menu_id)] = Number(row.harga_modal);
    }
  }

  return {
    orders,
    orderModal,
    menu,
    menuModal,
    expenses,
    salaries,
    absensi,
    settings,
    staf,
  };
}
