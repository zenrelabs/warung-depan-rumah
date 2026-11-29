import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function createSessionClient(url: string, anonKey: string) {
  const cookieStore = await cookies();
  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Diabaikan jika dipanggil dalam konteks yang tidak mengizinkan penulisan cookie
        }
      },
    },
  });
}

function createAdminClient(url: string, serviceRoleKey: string) {
  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

async function requireSuper() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!serviceRoleKey) {
    return {
      error: NextResponse.json(
        { error: "Kunci server belum diatur." },
        { status: 500 }
      ),
    };
  }

  if (!url || !anonKey) {
    return {
      error: NextResponse.json(
        { error: "Konfigurasi server belum lengkap." },
        { status: 500 }
      ),
    };
  }

  const supabase = await createSessionClient(url, anonKey);
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      error: NextResponse.json({ error: "Belum login." }, { status: 401 }),
    };
  }

  const admin = createAdminClient(url, serviceRoleKey);
  const { data: profile, error: profileError } = await admin
    .from("admin_profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || profile?.role !== "super") {
    return {
      error: NextResponse.json(
        { error: "Khusus Super Admin." },
        { status: 403 }
      ),
    };
  }

  return { admin };
}

export async function GET() {
  const auth = await requireSuper();
  if (auth.error) return auth.error;
  const { admin } = auth;

  const { data: profiles, error: listError } = await admin
    .from("admin_profiles")
    .select("id, nama, role, created_at")
    .eq("role", "kasir")
    .order("nama", { ascending: true });

  if (listError) {
    return NextResponse.json(
      { error: "Gagal mengambil daftar kasir." },
      { status: 500 }
    );
  }

  const now = Date.now();
  const kasir = await Promise.all(
    (profiles || []).map(async (row) => {
      const { data: userData } = await admin.auth.admin.getUserById(row.id);
      const user = userData?.user;
      const bannedUntil = user?.banned_until;
      const nonaktif = Boolean(
        bannedUntil && new Date(bannedUntil).getTime() > now
      );

      return {
        id: row.id,
        nama: row.nama,
        email: user?.email ?? "",
        created_at: row.created_at,
        nonaktif,
      };
    })
  );

  return NextResponse.json({ kasir });
}

export async function POST(request: Request) {
  const auth = await requireSuper();
  if (auth.error) return auth.error;
  const { admin } = auth;

  let body: { email?: unknown; password?: unknown; nama?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Format data tidak valid." },
      { status: 400 }
    );
  }

  const email = typeof body.email === "string" ? body.email.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const nama = typeof body.nama === "string" ? body.nama.trim() : "";

  if (!EMAIL_REGEX.test(email)) {
    return NextResponse.json(
      { error: "Format email tidak valid." },
      { status: 400 }
    );
  }

  if (password.length < 8) {
    return NextResponse.json(
      { error: "Password minimal 8 karakter." },
      { status: 400 }
    );
  }

  if (nama.length === 0) {
    return NextResponse.json(
      { error: "Nama wajib diisi." },
      { status: 400 }
    );
  }

  if (nama.length > 50) {
    return NextResponse.json(
      { error: "Nama maksimal 50 karakter." },
      { status: 400 }
    );
  }

  const { data: created, error: createError } =
    await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

  if (createError || !created.user) {
    const msg = (createError?.message || "").toLowerCase();
    if (msg.includes("already") || msg.includes("registered")) {
      return NextResponse.json(
        { error: "Email sudah terdaftar." },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Gagal membuat akun." },
      { status: 400 }
    );
  }

  const newUserId = created.user.id;
  const { error: insertError } = await admin.from("admin_profiles").insert({
    id: newUserId,
    nama,
    role: "kasir",
  });

  if (insertError) {
    try {
      await admin.auth.admin.deleteUser(newUserId);
    } catch {
      // Abaikan error rollback agar tetap mengembalikan pesan gagal simpan profil
    }
    return NextResponse.json(
      { error: "Gagal menyimpan profil kasir." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, id: newUserId }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireSuper();
  if (auth.error) return auth.error;
  const { admin } = auth;

  let body: { id?: unknown; aksi?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Format data tidak valid." },
      { status: 400 }
    );
  }

  const id = typeof body.id === "string" ? body.id.trim() : "";
  const aksi = typeof body.aksi === "string" ? body.aksi : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!id) {
    return NextResponse.json(
      { error: "ID kasir wajib diisi." },
      { status: 400 }
    );
  }

  if (
    aksi !== "reset_password" &&
    aksi !== "nonaktifkan" &&
    aksi !== "aktifkan"
  ) {
    return NextResponse.json(
      { error: "Aksi tidak valid." },
      { status: 400 }
    );
  }

  const { data: targetProfile, error: profileError } = await admin
    .from("admin_profiles")
    .select("id, role")
    .eq("id", id)
    .maybeSingle();

  if (profileError) {
    return NextResponse.json(
      { error: "Gagal memeriksa akun kasir." },
      { status: 500 }
    );
  }

  if (!targetProfile) {
    return NextResponse.json(
      { error: "Akun kasir tidak ditemukan." },
      { status: 404 }
    );
  }

  if (targetProfile.role !== "kasir") {
    return NextResponse.json(
      { error: "Hanya akun kasir yang bisa diubah di sini." },
      { status: 403 }
    );
  }

  let updateError: { message: string } | null = null;

  if (aksi === "reset_password") {
    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password minimal 8 karakter." },
        { status: 400 }
      );
    }
    const res = await admin.auth.admin.updateUserById(id, { password });
    updateError = res.error;
  } else if (aksi === "nonaktifkan") {
    const res = await admin.auth.admin.updateUserById(id, {
      ban_duration: "876000h",
    });
    updateError = res.error;
  } else {
    const res = await admin.auth.admin.updateUserById(id, {
      ban_duration: "none",
    });
    updateError = res.error;
  }

  if (updateError) {
    return NextResponse.json(
      { error: "Gagal memperbarui akun kasir." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
