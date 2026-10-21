import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME } from "@/lib/auth";
import { getUserTripsWithApi, createTripWithApi } from "@/lib/trips";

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

    const result = await getUserTripsWithApi(sessionCookie.value);

    if (!result.success) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal memuat daftar perjalanan." },
        { status: 400 }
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
    console.error("[GET /api/trips Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}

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

    const body = await req.json();
    const { tripName, destination, tripType, startDate, endDate, description, members } = body;

    if (!tripName || !tripName.trim()) {
      return NextResponse.json(
        { status: "error", message: "Nama perjalanan wajib diisi." },
        { status: 400 }
      );
    }

    if (!destination || !destination.trim()) {
      return NextResponse.json(
        { status: "error", message: "Destinasi utama wajib diisi." },
        { status: 400 }
      );
    }

    if (!tripType || (tripType !== "solo" && tripType !== "group")) {
      return NextResponse.json(
        { status: "error", message: "Jenis perjalanan harus berupa 'solo' atau 'group'." },
        { status: 400 }
      );
    }

    if (!startDate || !endDate) {
      return NextResponse.json(
        { status: "error", message: "Tanggal mulai dan tanggal selesai wajib diisi." },
        { status: 400 }
      );
    }

    const result = await createTripWithApi(sessionCookie.value, {
      tripName: tripName.trim(),
      destination: destination.trim(),
      tripType,
      startDate,
      endDate,
      description: description ? description.trim() : undefined,
      members: Array.isArray(members) ? members : undefined,
    });

    if (!result.success) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal membuat perjalanan." },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        status: "success",
        message: result.message || "Perjalanan berhasil dibuat.",
        data: result.data,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/trips Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}
