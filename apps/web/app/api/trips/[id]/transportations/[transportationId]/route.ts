import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME } from "@/lib/auth";
import {
  getTransportationDetailWithApi,
  updateTransportationWithApi,
  deleteTransportationWithApi,
} from "@/lib/transportations";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; transportationId: string }> }
) {
  try {
    const { id, transportationId } = await params;
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME);

    if (!sessionCookie?.value) {
      return NextResponse.json(
        { status: "error", message: "Sesi tidak valid atau telah berakhir." },
        { status: 401 }
      );
    }

    const result = await getTransportationDetailWithApi(sessionCookie.value, id, transportationId);

    if (!result.success || !result.data) {
      return NextResponse.json(
        { status: "error", message: result.error || "Transportasi tidak ditemukan." },
        { status: result.statusCode || 404 }
      );
    }

    const response = NextResponse.json({
      status: "success",
      data: result.data,
    });

    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    return response;
  } catch (err) {
    console.error("[GET /api/trips/:id/transportations/:transportationId Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; transportationId: string }> }
) {
  try {
    const { id, transportationId } = await params;
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME);

    if (!sessionCookie?.value) {
      return NextResponse.json(
        { status: "error", message: "Sesi tidak valid atau telah berakhir." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const result = await updateTransportationWithApi(sessionCookie.value, id, transportationId, body);

    if (!result.success) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal memperbarui transportasi." },
        { status: result.statusCode || 400 }
      );
    }

    return NextResponse.json({
      status: "success",
      message: result.message || "Transportasi berhasil diperbarui.",
      data: result.data,
    });
  } catch (err) {
    console.error("[PATCH /api/trips/:id/transportations/:transportationId Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; transportationId: string }> }
) {
  try {
    const { id, transportationId } = await params;
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME);

    if (!sessionCookie?.value) {
      return NextResponse.json(
        { status: "error", message: "Sesi tidak valid atau telah berakhir." },
        { status: 401 }
      );
    }

    const result = await deleteTransportationWithApi(sessionCookie.value, id, transportationId);

    if (!result.success) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal menghapus transportasi." },
        { status: result.statusCode || 400 }
      );
    }

    return NextResponse.json({
      status: "success",
      message: result.message || "Transportasi berhasil dihapus.",
    });
  } catch (err) {
    console.error("[DELETE /api/trips/:id/transportations/:transportationId Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}
