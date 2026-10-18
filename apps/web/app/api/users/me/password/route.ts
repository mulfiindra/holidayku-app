import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME, changeUserPasswordWithApi } from "@/lib/auth";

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
    const { currentPassword, newPassword, confirmPassword } = body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return NextResponse.json(
        { status: "error", message: "Semua kolom kata sandi wajib diisi." },
        { status: 400 }
      );
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json(
        { status: "error", message: "Konfirmasi kata sandi baru tidak cocok." },
        { status: 400 }
      );
    }

    if (newPassword.length < 8) {
      return NextResponse.json(
        { status: "error", message: "Kata sandi baru minimal 8 karakter." },
        { status: 400 }
      );
    }

    const result = await changeUserPasswordWithApi(
      sessionCookie.value,
      currentPassword,
      newPassword,
      confirmPassword
    );

    if (!result.success) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal mengubah kata sandi." },
        { status: 400 }
      );
    }

    const response = NextResponse.json({
      status: "success",
      message: result.message || "Kata sandi berhasil diubah.",
    });

    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    return response;
  } catch (err) {
    console.error("[PATCH /api/users/me/password Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}
