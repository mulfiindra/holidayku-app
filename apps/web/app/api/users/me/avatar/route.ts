import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME, uploadUserAvatarWithApi, deleteUserAvatarWithApi } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME);

    if (!sessionCookie?.value) {
      return NextResponse.json(
        { status: "error", message: "Sesi tidak valid atau telah berakhir." },
        { status: 401 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { status: "error", message: "File gambar foto profil wajib disertakan." },
        { status: 400 }
      );
    }

    const result = await uploadUserAvatarWithApi(sessionCookie.value, formData);

    if (!result.success || !result.avatarUrl) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal mengunggah foto profil." },
        { status: 400 }
      );
    }

    const response = NextResponse.json({
      status: "success",
      message: "Foto profil berhasil diperbarui.",
      avatarUrl: result.avatarUrl,
    });

    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    return response;
  } catch (err) {
    console.error("[POST /api/users/me/avatar Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME);

    if (!sessionCookie?.value) {
      return NextResponse.json(
        { status: "error", message: "Sesi tidak valid atau telah berakhir." },
        { status: 401 }
      );
    }

    const result = await deleteUserAvatarWithApi(sessionCookie.value);

    if (!result.success) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal menghapus foto profil." },
        { status: 400 }
      );
    }

    const response = NextResponse.json({
      status: "success",
      message: "Foto profil berhasil dihapus.",
    });

    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    return response;
  } catch (err) {
    console.error("[DELETE /api/users/me/avatar Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}
