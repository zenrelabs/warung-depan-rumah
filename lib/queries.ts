import { createClient as createBrowserClient } from "@/lib/supabase/client";
import type {
  MenuItem,
  Order,
  Settings,
  Expense,
  Salary,
  AdminProfile,
  Absensi,
  MenuModalMap,
  OrderModalMap,
} from "@/lib/types";

/* ============ SETTINGS ============ */
export async function getSettings(): Promise<Settings> {
  const supabase = createBrowserClient();
  const { data, error } = await supabase.from("settings").select("key, value");
  if (error) throw error;
  const obj: Settings = {};
  data.forEach((row) => {
    (obj as Record<string, string>)[row.key] = row.value ?? "";
  });
  return obj;
}

export async function setSetting(key: string, value: string) {
  const supabase = createBrowserClient();
  const { error } = await supabase
    .from("settings")
    .upsert({ key, value }, { onConflict: "key" });
  if (error) throw error;
}

/* ============ MENU ============ */
export async function getMenu(): Promise<MenuItem[]> {
  const supabase = createBrowserClient();
  const { data, error } = await supabase
    .from("menu")
    .select("*")
    .order("id", { ascending: true });
  if (error) throw error;
  return data as MenuItem[];
}

export async function saveMenuItem(item: Partial<MenuItem>): Promise<number> {
  const supabase = createBrowserClient();
  if (item.id) {
    const { error } = await supabase
      .from("menu")
      .update({
        nama: item.nama,
        kategori: item.kategori,
        harga: item.harga,
        deskripsi: item.deskripsi,
        status: item.status,
        rekomendasi: item.rekomendasi,
        foto: item.foto || undefined,
        stok: item.stok,
        updated_at: new Date().toISOString(),
      })
      .eq("id", item.id);
    if (error) throw error;
    return item.id;
  } else {
    const { data, error } = await supabase
      .from("menu")
      .insert({
        nama: item.nama,
        kategori: item.kategori,
        harga: item.harga,
        deskripsi: item.deskripsi,
        status: item.status || "tersedia",
        rekomendasi: item.rekomendasi || false,
        foto: item.foto || null,
        stok: item.stok,
      })
      .select("id")
      .single();
    if (error) throw error;
    return data.id as number;
  }
}

export async function getMenuModalMap(): Promise<MenuModalMap> {
  const supabase = createBrowserClient();
  const { data, error } = await supabase
    .from("menu_modal")
    .select("menu_id, harga_modal");
  if (error || !data) return {};
  const map: MenuModalMap = {};
  for (const row of data) {
    if (row.harga_modal !== null && row.harga_modal !== undefined) {
      map[Number(row.menu_id)] = Number(row.harga_modal);
    }
  }
  return map;
}

export async function saveMenuModal(menuId: number, harga: number | null) {
  const supabase = createBrowserClient();
  if (harga === null) {
    const { error } = await supabase
      .from("menu_modal")
      .delete()
      .eq("menu_id", menuId);
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from("menu_modal")
      .upsert({ menu_id: menuId, harga_modal: harga }, { onConflict: "menu_id" });
    if (error) throw error;
  }
}

export async function getOrderModalMap(): Promise<OrderModalMap> {
  const supabase = createBrowserClient();
  const map: OrderModalMap = {};
  const pageSize = 1000;
  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from("order_modal")
      .select("order_id, modal_per_item")
      .order("order_id", { ascending: true })
      .range(from, from + pageSize - 1);
    if (error) return {};
    if (!data || data.length === 0) break;
    for (const row of data) {
      if (row.modal_per_item && typeof row.modal_per_item === "object") {
        map[Number(row.order_id)] = row.modal_per_item as Record<string, number>;
      }
    }
    if (data.length < pageSize) break;
    from += pageSize;
  }

  return map;
}

export async function deleteMenuItem(id: number) {
  const supabase = createBrowserClient();
  const { error } = await supabase.from("menu").delete().eq("id", id);
  if (error) throw error;
}

export async function setMenuStatus(id: number, status: MenuItem["status"]) {
  const supabase = createBrowserClient();
  const { error } = await supabase
    .from("menu")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}

export const DEFAULT_MENU_ITEMS = [
  // Healthy Food
  {
    nama: "Salad",
    kategori: "Healthy Food",
    harga: 22000,
    deskripsi: "Aneka sayuran segar seperti kol ungu, selada, wortel, timun, jagung, tomat, dengan protein telur dan ayam, dipadukan dengan dressing pilihan.",
    status: "tersedia" as const,
    rekomendasi: false,
    stok: null,
    foto: null,
  },
  {
    nama: "Salad Roll",
    kategori: "Healthy Food",
    harga: 22000,
    deskripsi: "Aneka sayuran segar seperti kol ungu, selada, wortel, timun, jagung, tomat, dengan protein ayam, dibungkus dengan rice pepper dan dipadukan dengan dressing pilihan.",
    status: "tersedia" as const,
    rekomendasi: false,
    stok: null,
    foto: null,
  },

  // Roti Maryam
  {
    nama: "Roti Maryam + Karih Ayam",
    kategori: "Roti Maryam",
    harga: 28000,
    deskripsi: "Roti maryam dipadukan dengan karih ayam dan acar timun.",
    status: "tersedia" as const,
    rekomendasi: false,
    stok: null,
    foto: null,
  },
  {
    nama: "Roti Maryam Coklat Keju",
    kategori: "Roti Maryam",
    harga: 13000,
    deskripsi: "Roti maryam dipadukan dengan toping coklat keju.",
    status: "tersedia" as const,
    rekomendasi: false,
    stok: null,
    foto: null,
  },
  {
    nama: "Roti Maryam Keju",
    kategori: "Roti Maryam",
    harga: 12000,
    deskripsi: "Roti maryam dipadukan dengan toping keju dan skm.",
    status: "tersedia" as const,
    rekomendasi: false,
    stok: null,
    foto: null,
  },
  {
    nama: "Roti Maryam Manis",
    kategori: "Roti Maryam",
    harga: 10000,
    deskripsi: "Roti maryam dipadukan dengan toping manis glaze coklat/tiramisu.",
    status: "tersedia" as const,
    rekomendasi: false,
    stok: null,
    foto: null,
  },

  // Camilan
  {
    nama: "Pisang Roll",
    kategori: "Camilan",
    harga: 12000,
    deskripsi: "",
    status: "tersedia" as const,
    rekomendasi: false,
    stok: null,
    foto: null,
  },
  {
    nama: "Pisang Nugget",
    kategori: "Camilan",
    harga: 12000,
    deskripsi: "",
    status: "tersedia" as const,
    rekomendasi: false,
    stok: null,
    foto: null,
  },
  {
    nama: "Tela-Tela",
    kategori: "Camilan",
    harga: 10000,
    deskripsi: "",
    status: "tersedia" as const,
    rekomendasi: false,
    stok: null,
    foto: null,
  },
  {
    nama: "Kentang Goreng",
    kategori: "Camilan",
    harga: 10000,
    deskripsi: "",
    status: "tersedia" as const,
    rekomendasi: false,
    stok: null,
    foto: null,
  },

  // Es Teh
  {
    nama: "Es Teh Tawar",
    kategori: "Es Teh",
    harga: 4000,
    deskripsi: "",
    status: "tersedia" as const,
    rekomendasi: false,
    stok: null,
    foto: null,
  },
  {
    nama: "Es Teh Manis",
    kategori: "Es Teh",
    harga: 5000,
    deskripsi: "",
    status: "tersedia" as const,
    rekomendasi: false,
    stok: null,
    foto: null,
  },
  {
    nama: "Es Teh Leci",
    kategori: "Es Teh",
    harga: 8000,
    deskripsi: "",
    status: "tersedia" as const,
    rekomendasi: false,
    stok: null,
    foto: null,
  },
  {
    nama: "Es Teh Lemon",
    kategori: "Es Teh",
    harga: 8000,
    deskripsi: "",
    status: "tersedia" as const,
    rekomendasi: false,
    stok: null,
    foto: null,
  },
  {
    nama: "Es Teh Vanila",
    kategori: "Es Teh",
    harga: 8000,
    deskripsi: "",
    status: "tersedia" as const,
    rekomendasi: false,
    stok: null,
    foto: null,
  },
  {
    nama: "Es Teh Jeruk Nipis",
    kategori: "Es Teh",
    harga: 8000,
    deskripsi: "",
    status: "tersedia" as const,
    rekomendasi: false,
    stok: null,
    foto: null,
  },

  // Es Susu
  {
    nama: "Es Susu Coklat",
    kategori: "Es Susu",
    harga: 13000,
    deskripsi: "",
    status: "tersedia" as const,
    rekomendasi: false,
    stok: null,
    foto: null,
  },
  {
    nama: "Es Susu Pisang",
    kategori: "Es Susu",
    harga: 13000,
    deskripsi: "",
    status: "tersedia" as const,
    rekomendasi: false,
    stok: null,
    foto: null,
  },
  {
    nama: "Es Susu Vanila",
    kategori: "Es Susu",
    harga: 13000,
    deskripsi: "",
    status: "tersedia" as const,
    rekomendasi: false,
    stok: null,
    foto: null,
  },
  {
    nama: "Es Susu Strawberry",
    kategori: "Es Susu",
    harga: 13000,
    deskripsi: "",
    status: "tersedia" as const,
    rekomendasi: false,
    stok: null,
    foto: null,
  },
  {
    nama: "Es Susu Coco Pandan",
    kategori: "Es Susu",
    harga: 12000,
    deskripsi: "",
    status: "tersedia" as const,
    rekomendasi: false,
    stok: null,
    foto: null,
  },
  {
    nama: "Es Susu Kopi",
    kategori: "Es Susu",
    harga: 10000,
    deskripsi: "",
    status: "tersedia" as const,
    rekomendasi: false,
    stok: null,
    foto: null,
  },
];

export async function seedDefaultMenu(): Promise<number> {
  const supabase = createBrowserClient();
  const { data: existing, error: fetchErr } = await supabase.from("menu").select("nama");
  if (fetchErr) throw fetchErr;

  const existingNames = new Set((existing || []).map((item) => item.nama.toLowerCase().trim()));
  const toInsert = DEFAULT_MENU_ITEMS.filter((item) => !existingNames.has(item.nama.toLowerCase().trim()));

  if (toInsert.length === 0) return 0;

  const { error: insertErr } = await supabase.from("menu").insert(toInsert);
  if (insertErr) throw insertErr;

  return toInsert.length;
}

/* ============ ORDERS ============ */
export async function getOrders(): Promise<Order[]> {
  const supabase = createBrowserClient();
  const allOrders: Order[] = [];
  const pageSize = 1000;
  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(from, from + pageSize - 1);
    if (error) throw error;
    if (!data || data.length === 0) break;
    allOrders.push(...(data as Order[]));
    if (data.length < pageSize) break;
    from += pageSize;
  }

  return allOrders;
}

export async function getJumlahPesananDiproses(): Promise<number> {
  const supabase = createBrowserClient();
  const { count, error } = await supabase
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("status", "Diproses");
  if (error) throw error;
  return count ?? 0;
}

export async function getOrdersByIds(ids: string[]): Promise<Order[]> {
  const numericIds = ids
    .filter((id) => /^\d+$/.test(id))
    .map((id) => Number(id));
  if (numericIds.length === 0) return [];
  const supabase = createBrowserClient();
  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .in("id", numericIds)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as Order[];
}

export async function getOrdersByTokens(tokens: string[]): Promise<Order[]> {
  if (!tokens.length) return [];
  const supabase = createBrowserClient();
  const { data, error } = await supabase.rpc("ambil_pesanan_saya", {
    p_tokens: tokens,
  });
  if (error) throw error;
  return (data as Order[]) || [];
}

type CreateOrderPayload = {
  customerName: string;
  phone?: string;
  note?: string;
  items: { id: number; name: string; qty: number; price: number }[];
  payment: string;
};

export async function createOrder(payload: CreateOrderPayload): Promise<Order> {
  const supabase = createBrowserClient();
  const { data, error } = await supabase.rpc("buat_pesanan", {
    p_nama: payload.customerName || "Pelanggan",
    p_phone: payload.phone || null,
    p_note: payload.note || null,
    p_items: payload.items.map((it) => ({ id: it.id, qty: it.qty })),
    p_payment: payload.payment,
  });
  if (error) throw error;
  return data as Order;
}

async function decrementStockForItems(items: { id: number; qty: number }[]) {
  const supabase = createBrowserClient();
  for (const it of items) {
    const { data: menuRow } = await supabase
      .from("menu")
      .select("stok, status")
      .eq("id", it.id)
      .single();
    if (!menuRow || menuRow.stok === null) continue;
    const newStok = Math.max(0, Number(menuRow.stok) - it.qty);
    const updates: Partial<MenuItem> = { stok: newStok };
    if (newStok === 0 && menuRow.status === "tersedia") {
      updates.status = "habis";
    }
    await supabase.from("menu").update(updates).eq("id", it.id);
  }
}

export async function updateOrderStatus(id: number, status: Order["status"]) {
  const supabase = createBrowserClient();
  const { data: existing, error: fetchError } = await supabase
    .from("orders")
    .select("status, items")
    .eq("id", id)
    .single();
  if (fetchError) throw fetchError;

  const wasCancelled = existing.status === "Dibatalkan";
  const willBeCancelled = status === "Dibatalkan";

  const updates: Partial<Order> = { status, paid: status === "Selesai" };
  const { error } = await supabase.from("orders").update(updates).eq("id", id);
  if (error) throw error;

  if (!wasCancelled && willBeCancelled) {
    await restoreStockForItems(existing.items);
  } else if (wasCancelled && !willBeCancelled) {
    await decrementStockForItems(existing.items);
  }
}

async function restoreStockForItems(items: { id: number; qty: number }[]) {
  const supabase = createBrowserClient();
  for (const it of items) {
    const { data: menuRow } = await supabase
      .from("menu")
      .select("stok, status")
      .eq("id", it.id)
      .single();
    if (!menuRow || menuRow.stok === null) continue;
    const newStok = Number(menuRow.stok) + it.qty;
    const updates: Partial<MenuItem> = { stok: newStok };
    if (newStok > 0 && menuRow.status === "habis") {
      updates.status = "tersedia";
    }
    await supabase.from("menu").update(updates).eq("id", it.id);
  }
}

/* ============ KEUANGAN ============ */
export async function getExpenses(): Promise<Expense[]> {
  const supabase = createBrowserClient();
  const { data, error } = await supabase
    .from("expenses")
    .select("*")
    .order("tanggal", { ascending: false });
  if (error) throw error;
  return data as Expense[];
}

export async function addExpense(kategori: string, nominal: number, keterangan: string) {
  const supabase = createBrowserClient();
  const { error } = await supabase.from("expenses").insert({ kategori, nominal, keterangan });
  if (error) throw error;
}

export async function updateExpense(
  id: number,
  data: { kategori: string; nominal: number; keterangan: string; tanggal?: string }
) {
  const supabase = createBrowserClient();
  const payload: {
    kategori: string;
    nominal: number;
    keterangan: string;
    tanggal?: string;
  } = {
    kategori: data.kategori,
    nominal: data.nominal,
    keterangan: data.keterangan,
  };
  if (data.tanggal !== undefined) {
    payload.tanggal = data.tanggal;
  }
  const { error } = await supabase.from("expenses").update(payload).eq("id", id);
  if (error) throw error;
}

export async function deleteExpense(id: number) {
  const supabase = createBrowserClient();
  const { error } = await supabase.from("expenses").delete().eq("id", id);
  if (error) throw error;
}

export async function getSalaries(): Promise<Salary[]> {
  const supabase = createBrowserClient();
  const { data, error } = await supabase.from("salaries").select("*").order("nama");
  if (error) throw error;
  return data as Salary[];
}

export async function paySalary(salary: Salary) {
  const supabase = createBrowserClient();
  const { error } = await supabase
    .from("salaries")
    .update({ sudah_dibayar: true, tanggal_bayar: new Date().toISOString() })
    .eq("id", salary.id);
  if (error) throw error;
  await addExpense("Gaji", salary.nominal, "Gaji " + salary.nama);
}

/* ============ ADMIN PROFILE ============ */
export async function getMyProfile(): Promise<AdminProfile | null> {
  const supabase = createBrowserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data, error } = await supabase
    .from("admin_profiles")
    .select("*")
    .eq("id", user.id)
    .single();
  if (error) return null;
  return data as AdminProfile;
}

/* ============ ABSENSI ============ */
export function tanggalHariIniWITA(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Makassar" });
}

export function formatJamWITA(iso: string): string {
  return new Date(iso)
    .toLocaleTimeString("id-ID", {
      timeZone: "Asia/Makassar",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      hourCycle: "h23",
    })
    .replace(".", ":");
}

export function isTerlambat(jamMasukIso: string, jamMulai: string, toleransiMenit: string): boolean {
  const match = /^(\d{2}):(\d{2})$/.exec(jamMulai.trim());
  if (!match) return false;
  const startHour = Number(match[1]);
  const startMin = Number(match[2]);
  if (startHour > 23 || startMin > 59) return false;

  const d = new Date(jamMasukIso);
  if (Number.isNaN(d.getTime())) return false;

  const parsedTol = toleransiMenit.trim() === "" ? 0 : Number(toleransiMenit);
  const toleransi = Number.isFinite(parsedTol) ? parsedTol : 0;

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Makassar",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const hh = Number(parts.find((p) => p.type === "hour")?.value ?? 0) % 24;
  const mm = Number(parts.find((p) => p.type === "minute")?.value ?? 0);

  return hh * 60 + mm > startHour * 60 + startMin + toleransi;
}

export async function getAbsensiHariIni(): Promise<Absensi | null> {
  const supabase = createBrowserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data, error } = await supabase
    .from("absensi")
    .select("*")
    .eq("user_id", user.id)
    .eq("tanggal", tanggalHariIniWITA())
    .maybeSingle();
  if (error) throw error;
  return (data as Absensi) ?? null;
}

export async function getRiwayatAbsensiSaya(limit = 7): Promise<Absensi[]> {
  const supabase = createBrowserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];
  const { data, error } = await supabase
    .from("absensi")
    .select("*")
    .eq("user_id", user.id)
    .order("tanggal", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data as Absensi[]) || [];
}

export async function absenMasuk(): Promise<Absensi> {
  const supabase = createBrowserClient();
  const { data, error } = await supabase.rpc("absen_masuk");
  if (error) throw error;
  return data as Absensi;
}

export async function absenPulang(): Promise<Absensi> {
  const supabase = createBrowserClient();
  const { data, error } = await supabase.rpc("absen_pulang");
  if (error) throw error;
  return data as Absensi;
}

export async function getAbsensiRentang(dari: string, sampai: string): Promise<Absensi[]> {
  const supabase = createBrowserClient();
  const { data, error } = await supabase
    .from("absensi")
    .select("*")
    .gte("tanggal", dari)
    .lte("tanggal", sampai)
    .order("tanggal", { ascending: false })
    .order("jam_masuk", { ascending: true });
  if (error) throw error;
  return (data as Absensi[]) || [];
}

export async function getDaftarStaf(): Promise<{ id: string; nama: string; role: string }[]> {
  const supabase = createBrowserClient();
  const { data, error } = await supabase
    .from("admin_profiles")
    .select("id, nama, role")
    .order("nama", { ascending: true });
  if (error) throw error;
  return (data as { id: string; nama: string; role: string }[]) || [];
}