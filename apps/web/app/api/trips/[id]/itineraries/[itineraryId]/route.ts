import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME } from "@/lib/auth";
import {
  getItineraryDetailWithApi,
  updateItineraryWithApi,
  deleteItineraryWithApi,
} from "@/lib/itineraries";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; itineraryId: string }> }
) {
  try {
    const { id, itineraryId } = await params;
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME);

    if (!sessionCookie?.value) {
      return NextResponse.json(
        { status: "error", message: "Sesi tidak valid atau telah berakhir." },
        { status: 401 }
      );
    }

    const result = await getItineraryDetailWithApi(sessionCookie.value, id, itineraryId);

    if (!result.success || !result.data) {
      return NextResponse.json(
        { status: "error", message: result.error || "Agenda tidak ditemukan." },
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
    console.error("[GET /api/trips/:id/itineraries/:itineraryId Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; itineraryId: string }> }
) {
  try {
    const { id, itineraryId } = await params;
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME);

    if (!sessionCookie?.value) {
      return NextResponse.json(
        { status: "error", message: "Sesi tidak valid atau telah berakhir." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const result = await updateItineraryWithApi(sessionCookie.value, id, itineraryId, body);

    if (!result.success) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal memperbarui agenda." },
        { status: result.statusCode || 400 }
      );
    }

    return NextResponse.json({
      status: "success",
      message: result.message || "Agenda berhasil diperbarui.",
      data: result.data,
    });
  } catch (err) {
    console.error("[PATCH /api/trips/:id/itineraries/:itineraryId Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; itineraryId: string }> }
) {
  try {
    const { id, itineraryId } = await params;
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME);

    if (!sessionCookie?.value) {
      return NextResponse.json(
        { status: "error", message: "Sesi tidak valid atau telah berakhir." },
        { status: 401 }
      );
    }

    const result = await deleteItineraryWithApi(sessionCookie.value, id, itineraryId);

    if (!result.success) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal menghapus agenda." },
        { status: result.statusCode || 400 }
      );
    }

    return NextResponse.json({
      status: "success",
      message: result.message || "Agenda berhasil dihapus.",
    });
  } catch (err) {
    console.error("[DELETE /api/trips/:id/itineraries/:itineraryId Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}
