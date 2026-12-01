"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getSettings, setSetting } from "@/lib/queries";
import { uploadImage } from "@/lib/storage";
import type { Settings } from "@/lib/types";

export default function TokoPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const [namaToko, setNamaToko] = useState("");
  const [alamat, setAlamat] = useState("");
  const [wa, setWa] = useState("");
  const [ig, setIg] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const settings: Settings = await getSettings();
      setNamaToko(settings.StoreName || "");
      setAlamat(settings.StoreAddress || "");
      setWa(settings.StorePhone || "");
      setIg(settings.StoreIG || "");
      setLogoUrl(settings.StoreLogoUrl || "");
      setLoading(false);
    }
    load();
  }, []);

  function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  }

  async function handleSaveIdentitas() {
    setSaving(true);
    setMessage(null);
    try {
      let finalLogoUrl = logoUrl;
      if (logoFile) {
        setUploadingLogo(true);
        finalLogoUrl = await uploadImage(logoFile, "logo");
        setUploadingLogo(false);
      }
      await setSetting("StoreName", namaToko);
      await setSetting("StoreAddress", alamat);
      await setSetting("StorePhone", wa);
      await setSetting("StoreIG", ig);
      await setSetting("StoreLogoUrl", finalLogoUrl);
      setLogoUrl(finalLogoUrl);
      setLogoFile(null);
      setLogoPreview(null);
      setMessage("Identitas toko berhasil disimpan.");
    } catch (err) {
      console.error(err);
      setMessage("Gagal menyimpan identitas toko. Coba lagi.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="p-6 text-[var(--walnut)]">Memuat...</div>;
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
          Toko
        </h1>
      </div>

      {message && (
        <div className="rounded-lg border border-[var(--forest-tint)] bg-[var(--cream)] px-4 py-3 text-sm">
          {message}
        </div>
      )}

      {/* IDENTITAS TOKO */}
      <section className="space-y-4 rounded-xl border border-[var(--line)] bg-[var(--white)] p-4 md:p-6">
        <h2 className="font-display text-lg font-semibold text-[var(--forest)]">Identitas Toko</h2>

        <div className="flex items-center gap-4">
          <div className="w-20 h-20 rounded-full bg-[var(--cream-alt)] overflow-hidden flex items-center justify-center border border-[var(--line)]">
            {logoPreview || logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoPreview || logoUrl}
                alt="Logo toko"
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-xs text-[var(--walnut-soft)]">Belum ada logo</span>
            )}
          </div>
          <label className="cursor-pointer inline-flex items-center min-h-[44px] text-sm font-medium text-[var(--rust)] hover:underline">
            {uploadingLogo ? "Mengupload..." : "Ganti logo"}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleLogoChange}
              disabled={uploadingLogo}
            />
          </label>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium mb-1">Nama Toko</label>
            <input
              type="text"
              value={namaToko}
              onChange={(e) => setNamaToko(e.target.value)}
              className="w-full min-h-[44px] rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Alamat</label>
            <input
              type="text"
              value={alamat}
              onChange={(e) => setAlamat(e.target.value)}
              className="w-full min-h-[44px] rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Nomor WhatsApp</label>
            <input
              type="text"
              value={wa}
              onChange={(e) => setWa(e.target.value)}
              placeholder="cth: 6282315271827"
              className="w-full min-h-[44px] rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Instagram</label>
            <input
              type="text"
              value={ig}
              onChange={(e) => setIg(e.target.value)}
              placeholder="cth: depan.rumah18"
              className="w-full min-h-[44px] rounded-lg border border-[var(--line)] bg-[var(--white)] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <button
          onClick={handleSaveIdentitas}
          disabled={saving}
          className="min-h-[44px] rounded-lg bg-[var(--forest)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--forest-dark)] disabled:opacity-60"
        >
          {saving ? "Menyimpan..." : "Simpan Identitas"}
        </button>
      </section>
    </div>
  );
}
