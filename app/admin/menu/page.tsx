"use client";

import { useEffect, useRef, useState } from "react";
import {
  getMenu,
  saveMenuItem,
  deleteMenuItem,
  setMenuStatus,
  getMyProfile,
  getMenuModalMap,
  saveMenuModal,
} from "@/lib/queries";
import { uploadImage } from "@/lib/storage";
import type { MenuItem, AdminProfile, MenuModalMap } from "@/lib/types";

const CAT_ICON: Record<string, string> = {
  "Roti Maryam": "🫓",
  Camilan: "🍟",
  "Es Teh": "🥤",
  "Es Susu": "🥛",
  "Healthy Food": "🥗",
};

function rupiah(n: number) {
  return "Rp" + Math.round(n || 0).toLocaleString("id-ID");
}

type FormState = {
  id?: number;
  nama: string;
  kategori: string;
  harga: string;
  hargaModal: string;
  deskripsi: string;
  status: MenuItem["status"];
  rekomendasi: boolean;
  stok: string;
  foto: string;
};

const emptyForm: FormState = {
  nama: "",
  kategori: "",
  harga: "",
  hargaModal: "",
  deskripsi: "",
  status: "tersedia",
  rekomendasi: false,
  stok: "",
  foto: "",
};

export default function AdminMenuPage() {
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [modalMap, setModalMap] = useState<MenuModalMap>({});
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterKategori, setFilterKategori] = useState("");
  const [filterStatus, setFilterStatus] = useState<"" | "tersedia" | "habis">("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>("");
  const [saving, setSaving] = useState(false);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const isSuper = profile?.role === "super";

  function load() {
    setLoading(true);
    const tasks: Promise<unknown>[] = [getMenu().then(setMenu)];
    if (isSuper) {
      tasks.push(getMenuModalMap().then(setModalMap));
    }
    Promise.all(tasks).finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
    getMyProfile().then((p) => {
      setProfile(p);
      if (p?.role === "super") {
        getMenuModalMap().then(setModalMap);
      }
    });
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (showForm && !dialog.open) {
      dialog.showModal();
    } else if (!showForm && dialog.open) {
      dialog.close();
    }
  }, [showForm]);

  const categories = Array.from(new Set(menu.map((m) => m.kategori).filter(Boolean))) as string[];

  const trimmedSearch = search.trim().toLowerCase();
  const filtered = menu.filter((m) => {
    if (trimmedSearch && !m.nama.toLowerCase().includes(trimmedSearch)) {
      return false;
    }
    if (filterKategori && (m.kategori || "") !== filterKategori) {
      return false;
    }
    if (filterStatus && m.status !== filterStatus) {
      return false;
    }
    return true;
  });

  function openAdd() {
    setForm(emptyForm);
    setPendingFile(null);
    setPreview("");
    setShowForm(true);
  }

  function openEdit(m: MenuItem) {
    const modalVal = modalMap[m.id];
    setForm({
      id: m.id,
      nama: m.nama,
      kategori: m.kategori || "",
      harga: String(m.harga),
      hargaModal: modalVal === undefined ? "" : String(modalVal),
      deskripsi: m.deskripsi || "",
      status: m.status,
      rekomendasi: m.rekomendasi,
      stok: m.stok === null ? "" : String(m.stok),
      foto: m.foto || "",
    });
    setPendingFile(null);
    setPreview(m.foto || "");
    setShowForm(true);
  }

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPendingFile(file);
    setPreview(URL.createObjectURL(file));
  }

  async function handleSave() {
    if (!form.nama.trim() || !form.kategori.trim() || !form.harga) {
      alert("Nama, kategori, dan harga wajib diisi");
      return;
    }
    setSaving(true);
    try {
      let fotoUrl = form.foto;
      if (pendingFile) {
        fotoUrl = await uploadImage(pendingFile, "menu");
      }
      const nilaiModal = form.hargaModal.trim() === "" ? null : Number(form.hargaModal);
      const payload: Partial<MenuItem> = {
        id: form.id,
        nama: form.nama.trim(),
        kategori: form.kategori.trim(),
        harga: Number(form.harga) || 0,
        deskripsi: form.deskripsi.trim(),
        status: form.status,
        rekomendasi: form.rekomendasi,
        stok: form.stok === "" ? null : Number(form.stok),
        foto: fotoUrl,
      };
      const savedId = await saveMenuItem(payload);
      if (isSuper) {
        await saveMenuModal(savedId, nilaiModal);
      }
      setShowForm(false);
      load();
    } catch (err) {
      alert("Gagal menyimpan: " + (err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    if (!confirm("Hapus menu ini secara permanen?")) return;
    try {
      await deleteMenuItem(id);
      load();
    } catch (err) {
      alert("Gagal menghapus: " + (err as Error).message);
    }
  }

  async function handleToggleStatus(m: MenuItem) {
    const statusLama = m.status;
    const statusBaru: MenuItem["status"] =
      statusLama === "tersedia" ? "habis" : "tersedia";
    setMenu((prev) =>
      prev.map((item) =>
        item.id === m.id ? { ...item, status: statusBaru } : item
      )
    );
    try {
      await setMenuStatus(m.id, statusBaru);
    } catch (err) {
      setMenu((prev) =>
        prev.map((item) =>
          item.id === m.id ? { ...item, status: statusLama } : item
        )
      );
      alert("Gagal mengubah status: " + (err as Error).message);
    }
  }

  return (
    <div className="hp-menu-page p-4 md:p-6">
      <div className="flex justify-between items-start mb-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--forest-dark)] tracking-tight mb-1">Kelola Menu</h1>
          <p className="text-sm text-[var(--walnut-soft)]">Tambah, ubah, atau tandai status menu</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={openAdd}
            className="hidden md:block min-h-[44px] bg-[var(--rust)] text-white font-semibold text-sm rounded-lg px-4 py-2"
          >
            + Tambah Menu
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama menu..."
          className="w-full rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2 text-base md:text-sm"
        />
        <select
          value={filterKategori}
          onChange={(e) => setFilterKategori(e.target.value)}
          className="w-full rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2 text-base md:text-sm"
        >
          <option value="">Semua kategori</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value as "" | "tersedia" | "habis")}
          className="w-full rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2 text-base md:text-sm"
        >
          <option value="">Semua status</option>
          <option value="tersedia">Tersedia</option>
          <option value="habis">Habis</option>
        </select>
      </div>
      <p className="text-xs text-[var(--walnut-soft)] mb-3">{filtered.length} menu</p>

      {loading ? (
        <p className="text-sm text-[var(--walnut-soft)]">Memuat...</p>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-[var(--walnut-soft)]">Tidak ada menu yang cocok.</p>
      ) : (
        <>
          <div className="hidden md:block bg-[var(--white)] rounded-2xl shadow overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase text-[var(--walnut-soft)] border-b border-[var(--line)]">
                  <th className="p-3"></th>
                  <th className="p-3">Nama</th>
                  <th className="p-3">Kategori</th>
                  <th className="p-3">Harga</th>
                  {isSuper && <th className="p-3">Modal</th>}
                  <th className="p-3">Stok</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Rekomendasi</th>
                  <th className="p-3"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((m) => (
                  <tr key={m.id} className="border-b border-[var(--line)] last:border-0">
                    <td className="p-3">
                      <div className="w-9 h-9 rounded-lg bg-[var(--rust-tint)] flex items-center justify-center overflow-hidden text-lg" style={{ width: 36, height: 36, minWidth: 36, minHeight: 36 }}>
                        {m.foto ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={m.foto} alt={m.nama} className="w-full h-full object-cover" />
                        ) : (
                          CAT_ICON[m.kategori || ""] || "🍽"
                        )}
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="font-bold">{m.nama}</div>
                      <div className="text-xs text-[var(--walnut-soft)]">{m.deskripsi}</div>
                    </td>
                    <td className="p-3">{m.kategori}</td>
                    <td className="p-3 font-mono">{rupiah(m.harga)}</td>
                    {isSuper && (
                      <td className="p-3 font-mono text-[var(--walnut-soft)]">
                        {modalMap[m.id] === undefined ? "—" : rupiah(modalMap[m.id])}
                      </td>
                    )}
                    <td className="p-3 font-mono">{m.stok === null ? "—" : m.stok}</td>
                    <td className="p-3">
                      <span
                        className={
                          "text-xs font-bold px-2.5 py-1 rounded-full " +
                          (m.status === "tersedia"
                            ? "bg-[var(--green-tint)] text-[var(--green-ok)]"
                            : "bg-[var(--red-tint)] text-[var(--red)]")
                        }
                      >
                        {m.status === "tersedia" ? "Tersedia" : "Habis"}
                      </span>
                    </td>
                    <td className="p-3">{m.rekomendasi ? "⭐" : "-"}</td>
                    <td className="p-3">
                      <button onClick={() => openEdit(m)} className="text-[var(--walnut-soft)] px-1">
                        ✎
                      </button>
                      <button onClick={() => handleDelete(m.id)} className="text-[var(--walnut-soft)] px-1">
                        🗑
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden space-y-3">
            {filtered.map((m) => (
              <div
                key={m.id}
                className={`rounded-xl border border-[var(--line)] bg-[var(--white)] p-3 ${
                  m.status === "habis" ? "opacity-80" : ""
                }`}
              >
                <div className="flex gap-3">
                  <div
                    className="w-16 h-16 shrink-0 rounded-lg bg-[var(--rust-tint)] flex items-center justify-center overflow-hidden text-2xl"
                    style={{ width: 64, height: 64, minWidth: 64, minHeight: 64 }}
                  >
                    {m.foto ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={m.foto} alt={m.nama} className="w-full h-full object-cover" />
                    ) : (
                      CAT_ICON[m.kategori || ""] || "🍽"
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-bold">{m.nama}</div>
                    <div className="text-xs text-[var(--walnut-soft)]">{m.kategori}</div>
                    <div className="flex items-center gap-2 flex-wrap mt-1">
                      <span className="font-mono text-sm">{rupiah(m.harga)}</span>
                      {m.rekomendasi && (
                        <span className="bg-[var(--amber-tint)] text-[var(--amber)] text-[10px] font-bold px-2 py-0.5 rounded-full">
                          Rekomendasi
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-xs text-[var(--walnut-soft)] flex gap-3 mt-2">
                  <span>Stok: {m.stok === null ? "—" : m.stok}</span>
                  {isSuper && (
                    <span>
                      Modal:{" "}
                      {modalMap[m.id] === undefined ? "—" : rupiah(modalMap[m.id])}
                    </span>
                  )}
                </div>

                {m.deskripsi && (
                  <p className="text-xs text-[var(--walnut-soft)] line-clamp-2 mt-1">
                    {m.deskripsi}
                  </p>
                )}

                <div className="flex items-center justify-between gap-2 mt-3">
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(m)}
                    className={`min-h-[40px] px-3 rounded-full text-xs font-bold ${
                      m.status === "tersedia"
                        ? "bg-[var(--green-tint)] text-[var(--green-ok)]"
                        : "bg-[var(--red-tint)] text-[var(--red)]"
                    }`}
                  >
                    {m.status === "tersedia" ? "Tersedia" : "Habis"}
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(m)}
                      className="min-h-[40px] px-4 rounded-lg text-sm font-semibold border border-[var(--line)]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(m.id)}
                      className="min-h-[40px] px-4 rounded-lg text-sm font-semibold border border-[var(--red)] text-[var(--red)]"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {!showForm && (
        <button
          type="button"
          onClick={openAdd}
          className="hp-fab md:hidden fixed right-4 bottom-[76px] z-40 min-h-[44px] rounded-full bg-[var(--rust)] text-white font-semibold text-sm px-5 py-3 shadow-lg"
        >
          + Tambah Menu
        </button>
      )}

      <dialog
        ref={dialogRef}
        onClose={() => setShowForm(false)}
        className="hp-modal-penuh p-0 border-0 bg-[var(--white)] text-[var(--walnut)] backdrop:bg-black/40 w-full h-full max-w-none max-h-none m-0 rounded-none md:m-auto md:h-auto md:max-h-[90vh] md:max-w-md md:rounded-2xl"
      >
        <div className="hp-modal-inner flex flex-col h-full md:h-auto md:max-h-[90vh]">
          <div className="hp-modal-header flex-shrink-0 flex justify-between items-center px-4 py-3 border-b border-[var(--line)] md:px-6">
            <h3 className="text-lg font-semibold text-[var(--forest-dark)]">
              {form.id ? "Edit Menu" : "Tambah Menu"}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              aria-label="Tutup"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[var(--walnut-soft)]"
            >
              ✕
            </button>
          </div>

          <div className="hp-modal-body flex-1 min-h-0 overflow-y-auto p-4 md:p-6">
            <div className="mb-4">
              <label className="block text-xs font-bold text-[var(--walnut-soft)] mb-1">Foto Menu</label>
              <div className="flex items-center gap-3">
                <div className="w-16 h-16 rounded-xl bg-[var(--cream)] border border-dashed border-[var(--line)] flex items-center justify-center overflow-hidden text-2xl" style={{ width: 64, height: 64, minWidth: 64, minHeight: 64 }}>
                  {preview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={preview} alt="" className="w-full h-full object-cover" />
                  ) : (
                    CAT_ICON[form.kategori] || "🍽"
                  )}
                </div>
                <input type="file" accept="image/*" onChange={onFileChange} className="text-xs text-base md:text-sm bg-[var(--white)]" />
              </div>
            </div>

            <div className="mb-3">
              <label className="block text-xs font-bold text-[var(--walnut-soft)] mb-1">Nama Menu</label>
              <input
                value={form.nama}
                onChange={(e) => setForm({ ...form, nama: e.target.value })}
                className="w-full rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2 text-base md:text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
              <div>
                <label className="block text-xs font-bold text-[var(--walnut-soft)] mb-1">Kategori</label>
                <input
                  list="catList"
                  value={form.kategori}
                  onChange={(e) => setForm({ ...form, kategori: e.target.value })}
                  className="w-full rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2 text-base md:text-sm"
                  placeholder="Ketik/pilih kategori"
                />
                <datalist id="catList">
                  {categories.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="block text-xs font-bold text-[var(--walnut-soft)] mb-1">Harga (Rp)</label>
                <input
                  type="number"
                  value={form.harga}
                  onChange={(e) => setForm({ ...form, harga: e.target.value })}
                  className="w-full rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2 text-base md:text-sm"
                />
              </div>
            </div>

            {isSuper && (
              <div className="mb-3">
                <label className="block text-xs font-bold text-[var(--walnut-soft)] mb-1">
                  Harga Modal (Rp) — khusus Super Admin, dipakai untuk hitung laba di Laporan
                </label>
                <input
                  type="number"
                  value={form.hargaModal}
                  onChange={(e) => setForm({ ...form, hargaModal: e.target.value })}
                  placeholder="Kosongkan kalau belum tahu"
                  className="w-full rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2 text-base md:text-sm"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
              <div>
                <label className="block text-xs font-bold text-[var(--walnut-soft)] mb-1">Stok</label>
                <input
                  type="number"
                  value={form.stok}
                  onChange={(e) => setForm({ ...form, stok: e.target.value })}
                  placeholder="Kosongkan jika tak dihitung"
                  className="w-full rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2 text-base md:text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[var(--walnut-soft)] mb-1">Status</label>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as MenuItem["status"] })
                  }
                  className="w-full rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2 text-base md:text-sm"
                >
                  <option value="tersedia">Tersedia</option>
                  <option value="habis">Habis Sementara</option>
                </select>
              </div>
            </div>

            <div className="mb-3">
              <label className="block text-xs font-bold text-[var(--walnut-soft)] mb-1">Deskripsi</label>
              <textarea
                value={form.deskripsi}
                onChange={(e) => setForm({ ...form, deskripsi: e.target.value })}
                className="w-full rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2 text-base md:text-sm min-h-[64px]"
              />
            </div>

            <label className="flex items-center gap-2 text-sm font-semibold mb-2">
              <input
                type="checkbox"
                checked={form.rekomendasi}
                onChange={(e) => setForm({ ...form, rekomendasi: e.target.checked })}
                className="bg-[var(--white)] text-base md:text-sm"
              />
              Tandai sebagai rekomendasi/terlaris
            </label>
          </div>

          <div className="hp-modal-footer flex-shrink-0 flex justify-end gap-2 border-t border-[var(--line)] px-4 py-3 md:px-6 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <button
              onClick={() => setShowForm(false)}
              className="min-h-[44px] px-4 py-2 rounded-lg text-sm font-semibold border border-[var(--line)]"
            >
              Batal
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="min-h-[44px] px-4 py-2 rounded-lg text-sm font-semibold bg-[var(--rust)] text-white disabled:opacity-50"
            >
              {saving ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}