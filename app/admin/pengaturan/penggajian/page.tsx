"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getMyProfile, getSalaries, paySalary } from "@/lib/queries";
import type { AdminProfile, Salary } from "@/lib/types";

export default function PenggajianPage() {
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  const [salaries, setSalaries] = useState<Salary[]>([]);
  const [salariesLoading, setSalariesLoading] = useState(false);
  const [payingId, setPayingId] = useState<number | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const prof = await getMyProfile();
      setProfile(prof);

      if (prof?.role === "super") {
        setSalariesLoading(true);
        try {
          const list = await getSalaries();
          setSalaries(list);
        } finally {
          setSalariesLoading(false);
        }
      }
      setLoading(false);
    }
    load();
  }, []);

  async function handlePaySalary(s: Salary) {
    setPayingId(s.id);
    try {
      await paySalary(s);
      setSalaries((prev) =>
        prev.map((x) =>
          x.id === s.id
            ? { ...x, sudah_dibayar: true, tanggal_bayar: new Date().toISOString() }
            : x
        )
      );
    } catch (err) {
      console.error(err);
      setMessage("Gagal menandai gaji sebagai dibayar.");
    } finally {
      setPayingId(null);
    }
  }

  if (loading) {
    return <div className="p-6 text-[var(--walnut)]">Memuat...</div>;
  }

  if (profile?.role !== "super") {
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
          Penggajian
        </h1>
      </div>

      {message && (
        <div className="rounded-lg border border-[var(--forest-tint)] bg-[var(--cream)] px-4 py-3 text-sm">
          {message}
        </div>
      )}

      {/* PENGGAJIAN - KHUSUS SUPER */}
      <section className="space-y-4 rounded-xl border border-[var(--line)] bg-[var(--white)] p-4 md:p-6">
        <h2 className="font-display text-lg font-semibold text-[var(--forest)]">Penggajian</h2>
        {salariesLoading ? (
          <p className="text-sm text-[var(--walnut-soft)]">Memuat data gaji...</p>
        ) : salaries.length === 0 ? (
          <p className="text-sm text-[var(--walnut-soft)]">Belum ada data gaji.</p>
        ) : (
          <div className="divide-y divide-[var(--line)]">
            {salaries.map((s) => (
              <div key={s.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="text-sm font-medium">{s.nama}</p>
                  <p className="text-xs text-[var(--walnut-soft)] font-mono">
                    Rp {s.nominal.toLocaleString("id-ID")}
                    {s.sudah_dibayar && s.tanggal_bayar
                      ? ` · dibayar ${new Date(s.tanggal_bayar).toLocaleDateString("id-ID")}`
                      : ""}
                  </p>
                </div>
                {s.sudah_dibayar ? (
                  <span className="text-xs font-medium text-[var(--green-ok)]">✓ Sudah dibayar</span>
                ) : (
                  <button
                    onClick={() => handlePaySalary(s)}
                    disabled={payingId === s.id}
                    className="min-h-[44px] rounded-lg bg-[var(--rust)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--rust-dark)] disabled:opacity-60"
                  >
                    {payingId === s.id ? "Memproses..." : "Tandai Dibayar"}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
