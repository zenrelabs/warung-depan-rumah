"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getMyProfile } from "@/lib/queries";
import { createClient } from "@/lib/supabase/client";
import type { AdminProfile } from "@/lib/types";

type PasswordMessage = {
  type: "success" | "error";
  text: string;
} | null;

function formatPeran(role: AdminProfile["role"]): string {
  if (role === "super") return "Super Admin";
  if (role === "admin") return "Admin";
  return "Kasir";
}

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

function PasswordField({
  id,
  label,
  value,
  onChange,
  visible,
  onToggleVisible,
  autoComplete,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  visible: boolean;
  onToggleVisible: () => void;
  autoComplete?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium mb-1">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          className="w-full min-h-[44px] rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2 pr-11 text-base md:text-sm"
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
    </div>
  );
}

export default function AkunPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);

  const [passwordLama, setPasswordLama] = useState("");
  const [passwordBaru, setPasswordBaru] = useState("");
  const [ulangiPassword, setUlangiPassword] = useState("");
  const [showLama, setShowLama] = useState(false);
  const [showBaru, setShowBaru] = useState(false);
  const [showUlangi, setShowUlangi] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<PasswordMessage>(null);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const supabase = createClient();
        const [prof, userRes] = await Promise.all([
          getMyProfile(),
          supabase.auth.getUser(),
        ]);
        if (cancelled) return;
        setProfile(prof);
        setEmail(userRes.data.user?.email ?? "");
      } catch (err) {
        console.error(err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleGantiPassword(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);

    if (!passwordLama || !passwordBaru || !ulangiPassword) {
      setMessage({ type: "error", text: "Semua isian password wajib diisi." });
      return;
    }

    if (passwordBaru.length < 8) {
      setMessage({ type: "error", text: "Password baru minimal 8 karakter." });
      return;
    }

    if (passwordBaru !== ulangiPassword) {
      setMessage({ type: "error", text: "Ulangi password tidak sama." });
      return;
    }

    if (passwordBaru === passwordLama) {
      setMessage({
        type: "error",
        text: "Password baru harus berbeda dari yang lama.",
      });
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password: passwordLama,
      });

      if (signInError) {
        setMessage({ type: "error", text: "Password saat ini salah." });
        return;
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password: passwordBaru,
      });

      if (updateError) {
        setMessage({
          type: "error",
          text: "Gagal mengganti password. Coba lagi.",
        });
        return;
      }

      setPasswordLama("");
      setPasswordBaru("");
      setUlangiPassword("");
      setShowLama(false);
      setShowBaru(false);
      setShowUlangi(false);
      setMessage({ type: "success", text: "Password berhasil diganti." });
    } catch (err) {
      console.error(err);
      setMessage({
        type: "error",
        text: "Gagal mengganti password. Coba lagi.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleKeluar() {
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push("/admin/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  if (loading) {
    return <div className="p-6 text-[var(--walnut)]">Memuat...</div>;
  }

  if (!profile) {
    return null;
  }

  return (
    <div className="max-w-2xl mx-auto p-4 md:p-6 space-y-8 text-[var(--walnut)]">
      <div>
        <Link
          href="/admin/pengaturan"
          className="text-sm text-[var(--rust)] hover:underline inline-flex items-center min-h-[44px] mb-2"
        >
          ← Pengaturan
        </Link>
        <h1 className="font-display text-3xl font-bold text-[var(--forest-dark)] tracking-tight">
          Akun
        </h1>
      </div>

      {/* PROFIL */}
      <section className="space-y-4 rounded-xl border border-[var(--line)] bg-[var(--white)] p-4 md:p-6">
        <h2 className="font-display text-lg font-semibold text-[var(--forest)]">
          Profil
        </h2>
        <div className="space-y-3">
          <div>
            <p className="text-xs text-[var(--walnut-soft)]">Nama</p>
            <p className="text-sm font-medium">{profile.nama}</p>
          </div>
          <div>
            <p className="text-xs text-[var(--walnut-soft)]">Peran</p>
            <p className="text-sm font-medium">{formatPeran(profile.role)}</p>
          </div>
          <div>
            <p className="text-xs text-[var(--walnut-soft)]">Email</p>
            <p className="text-sm font-medium">{email || "—"}</p>
          </div>
        </div>
      </section>

      {/* GANTI PASSWORD */}
      <section className="space-y-4 rounded-xl border border-[var(--line)] bg-[var(--white)] p-4 md:p-6">
        <h2 className="font-display text-lg font-semibold text-[var(--forest)]">
          Ganti Password
        </h2>

        {message && (
          <div
            className={`rounded-lg px-3 py-2 text-sm ${
              message.type === "success"
                ? "bg-[var(--green-tint)] text-[var(--green-ok)]"
                : "bg-[var(--red-tint)] text-[var(--red)]"
            }`}
          >
            {message.text}
          </div>
        )}

        <form onSubmit={handleGantiPassword} className="space-y-3">
          <PasswordField
            id="password-saat-ini"
            label="Password saat ini"
            value={passwordLama}
            onChange={setPasswordLama}
            visible={showLama}
            onToggleVisible={() => setShowLama((prev) => !prev)}
            autoComplete="current-password"
          />

          <PasswordField
            id="password-baru"
            label="Password baru"
            value={passwordBaru}
            onChange={setPasswordBaru}
            visible={showBaru}
            onToggleVisible={() => setShowBaru((prev) => !prev)}
            autoComplete="new-password"
          />

          <PasswordField
            id="ulangi-password-baru"
            label="Ulangi password baru"
            value={ulangiPassword}
            onChange={setUlangiPassword}
            visible={showUlangi}
            onToggleVisible={() => setShowUlangi((prev) => !prev)}
            autoComplete="new-password"
          />

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[var(--forest)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--forest-dark)] disabled:opacity-60 min-h-[44px]"
          >
            {saving ? "Memproses..." : "Ganti Password"}
          </button>
        </form>
      </section>

      {/* KELUAR */}
      <section className="space-y-4 rounded-xl border border-[var(--line)] bg-[var(--white)] p-4 md:p-6">
        <h2 className="font-display text-lg font-semibold text-[var(--forest)]">
          Keluar
        </h2>
        <button
          type="button"
          onClick={handleKeluar}
          disabled={signingOut}
          className="w-full rounded-lg border border-[var(--red)] px-4 py-2 text-sm font-medium text-[var(--red)] hover:bg-[var(--red-tint)] min-h-[44px]"
        >
          Keluar
        </button>
      </section>
    </div>
  );
}
