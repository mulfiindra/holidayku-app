import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME } from "@/lib/auth";
import {
  getTripChecklistsWithApi,
  createChecklistItemWithApi,
} from "@/lib/checklists";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME);

    if (!sessionCookie?.value) {
      return NextResponse.json(
        { status: "error", message: "Sesi tidak valid atau telah berakhir." },
        { status: 401 }
      );
    }

    const result = await getTripChecklistsWithApi(sessionCookie.value, id);

    if (!result.success) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal memuat daftar checklist." },
        { status: result.statusCode || 400 }
      );
    }

    const response = NextResponse.json({
      status: "success",
      count: result.count,
      summary: result.summary,
      data: result.data,
    });

    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    return response;
  } catch (err) {
    console.error("[GET /api/trips/:id/checklists Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME);

    if (!sessionCookie?.value) {
      return NextResponse.json(
        { status: "error", message: "Sesi tidak valid atau telah berakhir." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { item, is_completed } = body;

    if (!item || !String(item).trim()) {
      return NextResponse.json(
        { status: "error", message: "Nama item checklist wajib diisi." },
        { status: 400 }
      );
    }

    const result = await createChecklistItemWithApi(sessionCookie.value, id, {
      item: String(item).trim(),
      is_completed: Boolean(is_completed ?? false),
    });

    if (!result.success) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal menambahkan item checklist." },
        { status: result.statusCode || 400 }
      );
    }

    return NextResponse.json(
      {
        status: "success",
        message: result.message || "Item checklist berhasil ditambahkan.",
        data: result.data,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/trips/:id/checklists Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}
