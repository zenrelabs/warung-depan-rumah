"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { getMyProfile } from "@/lib/queries";
import type { AdminProfile } from "@/lib/types";

type KasirItem = {
  id: string;
  nama: string;
  email: string;
  created_at: string;
  nonaktif: boolean;
};

type SectionMessage = {
  type: "success" | "error";
  text: string;
} | null;

function PasswordEyeIcon({ visible }: { visible: boolean }) {
  return visible ? (
    <svg
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  ) : (
    <svg
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function PasswordInput({
  id,
  value,
  onChange,
  visible,
  onToggleVisible,
  placeholder,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  visible: boolean;
  onToggleVisible: () => void;
  placeholder?: string;
}) {
  return (
    <div className="relative">
      <input
        id={id}
        type={visible ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full min-h-[44px] rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2 pr-11 text-sm"
      />
      <button
        type="button"
        onClick={onToggleVisible}
        aria-label={visible ? "Sembunyikan sandi" : "Tampilkan sandi"}
        className="absolute right-0 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center text-[var(--walnut-soft)] hover:text-[var(--walnut)]"
      >
        <PasswordEyeIcon visible={visible} />
      </button>
    </div>
  );
}

async function parseJsonSafe(res: Response): Promise<{ error?: string; kasir?: KasirItem[] } | null> {
  try {
    return (await res.json()) as { error?: string; kasir?: KasirItem[] };
  } catch {
    return null;
  }
}

export default function KelolaKasirPage() {
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Section A: Tambah Kasir
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [createMessage, setCreateMessage] = useState<SectionMessage>(null);

  // Section B: Daftar Kasir
  const [kasirList, setKasirList] = useState<KasirItem[]>([]);
  const [listLoading, setListLoading] = useState(false);
  const [listMessage, setListMessage] = useState<SectionMessage>(null);
  const [resetId, setResetId] = useState<string | null>(null);
  const [resetPassword, setResetPassword] = useState("");
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchKasir = useCallback(async () => {
    setListLoading(true);
    try {
      const res = await fetch("/api/kasir");
      const data = await parseJsonSafe(res);
      if (!res.ok) {
        setListMessage({
          type: "error",
          text: data?.error || "Gagal memuat daftar kasir.",
        });
        return;
      }
      setKasirList(data?.kasir ?? []);
    } catch {
      setListMessage({ type: "error", text: "Gagal menghubungi server." });
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      setLoading(true);
      try {
        const prof = await getMyProfile();
        if (cancelled) return;
        setProfile(prof);
        setLoading(false);
        if (prof?.role === "super") {
          await fetchKasir();
        }
      } catch {
        if (!cancelled) setLoading(false);
      }
    }
    init();
    return () => {
      cancelled = true;
    };
  }, [fetchKasir]);

  async function handleBuatAkun(e: React.FormEvent) {
    e.preventDefault();
    setCreateMessage(null);

    const trimmedNama = nama.trim();
    const trimmedEmail = email.trim();

    if (!trimmedNama || !trimmedEmail || !password) {
      setCreateMessage({
        type: "error",
        text: "Nama, email, dan password wajib diisi.",
      });
      return;
    }

    if (password.length < 8) {
      setCreateMessage({
        type: "error",
        text: "Password minimal 8 karakter.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/kasir", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: trimmedNama,
          email: trimmedEmail,
          password,
        }),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) {
        setCreateMessage({
          type: "error",
          text: data?.error || "Gagal membuat akun kasir.",
        });
        return;
      }

      setNama("");
      setEmail("");
      setPassword("");
      setShowPassword(false);
      setCreateMessage({
        type: "success",
        text: "Akun kasir berhasil dibuat.",
      });
      await fetchKasir();
    } catch {
      setCreateMessage({ type: "error", text: "Gagal menghubungi server." });
    } finally {
      setSubmitting(false);
    }
  }

  function handleBukaReset(id: string) {
    setResetId(id);
    setResetPassword("");
    setShowResetPassword(false);
    setListMessage(null);
  }

  function handleBatalReset() {
    setResetId(null);
    setResetPassword("");
    setShowResetPassword(false);
  }

  async function handleSimpanReset(id: string) {
    setListMessage(null);
    if (resetPassword.length < 8) {
      setListMessage({
        type: "error",
        text: "Password minimal 8 karakter.",
      });
      return;
    }

    setBusyId(id);
    try {
      const res = await fetch("/api/kasir", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          aksi: "reset_password",
          password: resetPassword,
        }),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) {
        setListMessage({
          type: "error",
          text: data?.error || "Gagal mengganti password.",
        });
        return;
      }

      handleBatalReset();
      setListMessage({ type: "success", text: "Password diganti." });
    } catch {
      setListMessage({ type: "error", text: "Gagal menghubungi server." });
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleStatus(kasir: KasirItem) {
    const pesanKonfirmasi = kasir.nonaktif
      ? "Aktifkan kembali akun ini?"
      : "Nonaktifkan akun ini? Kasir tidak akan bisa login lagi.";

    if (!window.confirm(pesanKonfirmasi)) return;

    setListMessage(null);
    setBusyId(kasir.id);
    try {
      const res = await fetch("/api/kasir", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: kasir.id,
          aksi: kasir.nonaktif ? "aktifkan" : "nonaktifkan",
        }),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) {
        setListMessage({
          type: "error",
          text: data?.error || "Gagal memperbarui status akun.",
        });
        return;
      }

      if (resetId === kasir.id) {
        handleBatalReset();
      }
      await fetchKasir();
    } catch {
      setListMessage({ type: "error", text: "Gagal menghubungi server." });
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return <div className="p-6 text-[var(--walnut)]">Memuat...</div>;
  }

  if (profile?.role !== "super") {
    return null;
  }

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-6 space-y-8 text-[var(--walnut)]">
      <div>
        <Link
          href="/admin/pengaturan"
          className="text-sm text-[var(--rust)] hover:underline inline-flex items-center min-h-[44px] mb-2"
        >
          ← Pengaturan
        </Link>
        <h1 className="font-display text-3xl font-bold text-[var(--forest-dark)] tracking-tight">
          Kelola Kasir
        </h1>
      </div>

      {/* SECTION A: TAMBAH KASIR */}
      <section className="space-y-4 rounded-xl border border-[var(--line)] bg-[var(--white)] p-4 md:p-6">
        <h2 className="font-display text-lg font-semibold text-[var(--forest)]">
          Tambah Kasir
        </h2>

        {createMessage && (
          <div
            className={`rounded-lg border px-4 py-3 text-sm ${
              createMessage.type === "error"
                ? "border-[var(--red)] bg-[var(--red-tint)] text-[var(--red)]"
                : "border-[var(--forest-tint)] bg-[var(--cream)]"
            }`}
          >
            {createMessage.text}
          </div>
        )}

        <form onSubmit={handleBuatAkun} className="space-y-3">
          <div>
            <label htmlFor="kasir-nama" className="block text-sm font-medium mb-1">
              Nama
            </label>
            <input
              id="kasir-nama"
              type="text"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              className="w-full min-h-[44px] rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="kasir-email" className="block text-sm font-medium mb-1">
              Email
            </label>
            <input
              id="kasir-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full min-h-[44px] rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="kasir-password" className="block text-sm font-medium mb-1">
              Password
            </label>
            <PasswordInput
              id="kasir-password"
              value={password}
              onChange={setPassword}
              visible={showPassword}
              onToggleVisible={() => setShowPassword((prev) => !prev)}
            />
          </div>

          <p className="text-xs text-[var(--walnut-soft)]">
            Password minimal 8 karakter. Beritahukan password ini langsung ke kasir; setelah akun dibuat password tidak akan ditampilkan lagi.
          </p>

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] rounded-lg bg-[var(--forest)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--forest-dark)] disabled:opacity-60"
          >
            {submitting ? "Memproses..." : "Buat Akun"}
          </button>
        </form>
      </section>

      {/* SECTION B: DAFTAR KASIR */}
      <section className="space-y-4 rounded-xl border border-[var(--line)] bg-[var(--white)] p-4 md:p-6">
        <h2 className="font-display text-lg font-semibold text-[var(--forest)]">
          Daftar Kasir
        </h2>

        {listMessage && (
          <div
            className={`rounded-lg border px-4 py-3 text-sm ${
              listMessage.type === "error"
                ? "border-[var(--red)] bg-[var(--red-tint)] text-[var(--red)]"
                : "border-[var(--forest-tint)] bg-[var(--cream)]"
            }`}
          >
            {listMessage.text}
          </div>
        )}

        {listLoading && kasirList.length === 0 ? (
          <p className="text-sm text-[var(--walnut-soft)]">Memuat daftar kasir...</p>
        ) : kasirList.length === 0 ? (
          <p className="text-sm text-[var(--walnut-soft)]">Belum ada akun kasir.</p>
        ) : (
          <div className="divide-y divide-[var(--line)]">
            {kasirList.map((kasir) => {
              const isResetOpen = resetId === kasir.id;
              const isBusy = busyId === kasir.id;

              return (
                <div key={kasir.id} className="py-3 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium">{kasir.nama}</span>
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            kasir.nonaktif
                              ? "bg-[var(--red-tint)] text-[var(--red)]"
                              : "bg-[var(--green-tint)] text-[var(--green-ok)]"
                          }`}
                        >
                          {kasir.nonaktif ? "Nonaktif" : "Aktif"}
                        </span>
                      </div>
                      <p className="font-mono text-xs text-[var(--walnut-soft)]">
                        {kasir.email}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => handleBukaReset(kasir.id)}
                        disabled={isBusy}
                        className="min-h-[44px] rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--cream)] disabled:opacity-60"
                      >
                        Reset Password
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleStatus(kasir)}
                        disabled={isBusy}
                        className={`min-h-[44px] rounded-lg border px-3 py-1.5 text-xs font-medium disabled:opacity-60 ${
                          kasir.nonaktif
                            ? "border-[var(--forest)] text-[var(--forest)] hover:bg-[var(--forest-tint)]"
                            : "border-[var(--red)] text-[var(--red)] hover:bg-[var(--red-tint)]"
                        }`}
                      >
                        {kasir.nonaktif ? "Aktifkan kembali" : "Nonaktifkan"}
                      </button>
                    </div>
                  </div>

                  {isResetOpen && (
                    <div className="rounded-lg border border-[var(--line)] bg-[var(--cream)] p-3 space-y-2">
                      <label className="block text-xs font-medium text-[var(--walnut-soft)]">
                        Password baru (minimal 8 karakter)
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <div className="flex-1">
                          <PasswordInput
                            value={resetPassword}
                            onChange={setResetPassword}
                            visible={showResetPassword}
                            onToggleVisible={() =>
                              setShowResetPassword((prev) => !prev)
                            }
                            placeholder="Masukkan password baru"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleSimpanReset(kasir.id)}
                            disabled={isBusy}
                            className="min-h-[44px] rounded-lg bg-[var(--forest)] px-3 py-2 text-xs font-medium text-white hover:bg-[var(--forest-dark)] disabled:opacity-60"
                          >
                            {isBusy ? "Memproses..." : "Simpan"}
                          </button>
                          <button
                            type="button"
                            onClick={handleBatalReset}
                            disabled={isBusy}
                            className="min-h-[44px] rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2 text-xs font-medium hover:bg-[var(--cream-alt)] disabled:opacity-60"
                          >
                            Batal
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <p className="text-xs text-[var(--walnut-soft)]">
          Kasir yang dinonaktifkan masih bisa memakai sesi yang sedang berjalan sampai habis (biasanya sekitar 1 jam), tetapi tidak bisa login lagi.
        </p>
      </section>
    </div>
  );
}
