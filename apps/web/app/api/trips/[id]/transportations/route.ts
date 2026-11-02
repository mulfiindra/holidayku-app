import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME } from "@/lib/auth";
import {
  getTripTransportationsWithApi,
  createTransportationWithApi,
} from "@/lib/transportations";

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

    const result = await getTripTransportationsWithApi(sessionCookie.value, id);

    if (!result.success) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal memuat daftar transportasi." },
        { status: result.statusCode || 400 }
      );
    }

    const response = NextResponse.json({
      status: "success",
      count: result.count,
      data: result.data,
    });

    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    return response;
  } catch (err) {
    console.error("[GET /api/trips/:id/transportations Error]", err);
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
    const {
      master_transportation_type_id,
      type,
      provider,
      departure,
      destination,
      departure_time,
      arrival_time,
      description,
    } = body;

    const parsedMasterId =
      master_transportation_type_id !== undefined && master_transportation_type_id !== null
        ? Number(master_transportation_type_id)
        : undefined;

    if (!parsedMasterId && (!type || !String(type).trim())) {
      return NextResponse.json(
        { status: "error", message: "Jenis transportasi wajib dipilih." },
        { status: 400 }
      );
    }

    const result = await createTransportationWithApi(sessionCookie.value, id, {
      master_transportation_type_id: parsedMasterId,
      type: type ? String(type).trim() : undefined,
      provider: provider ? String(provider).trim() : undefined,
      departure: departure ? String(departure).trim() : undefined,
      destination: destination ? String(destination).trim() : undefined,
      departure_time: departure_time || undefined,
      arrival_time: arrival_time || undefined,
      description: description ? String(description).trim() : undefined,
    });

    if (!result.success) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal menambahkan transportasi." },
        { status: result.statusCode || 400 }
      );
    }

    return NextResponse.json(
      {
        status: "success",
        message: result.message || "Transportasi berhasil ditambahkan.",
        data: result.data,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/trips/:id/transportations Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}
