import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME } from "@/lib/auth";
import { updateTripMemberWithApi, deleteTripMemberWithApi } from "@/lib/members";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; memberId: string }> }
) {
  try {
    const { id, memberId } = await params;
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME);

    if (!sessionCookie?.value) {
      return NextResponse.json(
        { status: "error", message: "Sesi tidak valid atau telah berakhir." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const result = await updateTripMemberWithApi(sessionCookie.value, id, memberId, body);

    if (!result.success) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal memperbarui data anggota." },
        { status: result.statusCode || 400 }
      );
    }

    return NextResponse.json({
      status: "success",
      message: "Data anggota berhasil diperbarui.",
      data: result.data,
    });
  } catch (err) {
    console.error("[PATCH /api/trips/:id/members/:memberId Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; memberId: string }> }
) {
  try {
    const { id, memberId } = await params;
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME);

    if (!sessionCookie?.value) {
      return NextResponse.json(
        { status: "error", message: "Sesi tidak valid atau telah berakhir." },
        { status: 401 }
      );
    }

    const result = await deleteTripMemberWithApi(sessionCookie.value, id, memberId);

    if (!result.success) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal menghapus anggota." },
        { status: result.statusCode || 400 }
      );
    }

    return NextResponse.json({
      status: "success",
      message: "Anggota berhasil dihapus.",
    });
  } catch (err) {
    console.error("[DELETE /api/trips/:id/members/:memberId Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}
