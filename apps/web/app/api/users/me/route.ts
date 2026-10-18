import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME, getUserProfileWithApi, updateUserNameWithApi } from "@/lib/auth";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME);

    if (!sessionCookie?.value) {
      return NextResponse.json(
        { status: "error", message: "Sesi tidak valid atau telah berakhir." },
        { status: 401 }
      );
    }

    const result = await getUserProfileWithApi(sessionCookie.value);

    if (!result.success || !result.user) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal memuat profil." },
        { status: 401 }
      );
    }

    const response = NextResponse.json({
      status: "success",
      user: result.user,
    });

    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    return response;
  } catch (err) {
    console.error("[GET /api/users/me Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME);

    if (!sessionCookie?.value) {
      return NextResponse.json(
        { status: "error", message: "Sesi tidak valid atau telah berakhir." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { name } = body;

    const trimmedName = name ? name.trim() : "";
    if (!trimmedName) {
      return NextResponse.json(
        { status: "error", message: "Nama lengkap wajib diisi." },
        { status: 400 }
      );
    }

    if (trimmedName.length < 2 || trimmedName.length > 100) {
      return NextResponse.json(
        { status: "error", message: "Nama lengkap harus memiliki panjang 2 hingga 100 karakter." },
        { status: 400 }
      );
    }

    const result = await updateUserNameWithApi(sessionCookie.value, trimmedName);

    if (!result.success || !result.user) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal memperbarui nama lengkap." },
        { status: 400 }
      );
    }

    const response = NextResponse.json({
      status: "success",
      message: "Nama lengkap berhasil diperbarui.",
      user: result.user,
    });

    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    return response;
  } catch (err) {
    console.error("[PATCH /api/users/me Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}
