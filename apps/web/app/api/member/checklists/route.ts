import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getMemberChecklistsWithApi, createMemberChecklistWithApi } from "@/lib/members";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const cookieStore = await cookies();
    const memberCookie = cookieStore.get("holidayku_member_session")?.value;
    const adminCookie = cookieStore.get("holidayku_session")?.value;
    const authHeader = req.headers.get("authorization");
    const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.substring(7).trim() : undefined;
    const searchParams = req.nextUrl.searchParams;
    const tripId = searchParams.get("trip_id") || searchParams.get("tripId") || req.headers.get("x-trip-id") || undefined;
    const token = bearerToken || (tripId && adminCookie ? adminCookie : (memberCookie || adminCookie));

    if (!token) {
      return NextResponse.json(
        { status: "error", message: "Sesi tidak valid atau telah berakhir." },
        { status: 401 }
      );
    }

    const result = await getMemberChecklistsWithApi(token, tripId);

    if (!result.success || !result.data) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal memuat checklist perjalanan." },
        { status: result.statusCode || 401 }
      );
    }

    const response = NextResponse.json({
      status: "success",
      items: result.data.items,
      admin_checklists: result.data.admin_checklists,
      personal_checklists: result.data.personal_checklists,
      summary: result.data.summary,
      data: result.data,
    });

    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    return response;
  } catch (err) {
    console.error("[GET /api/member/checklists Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const cookieStore = await cookies();
    const memberCookie = cookieStore.get("holidayku_member_session")?.value;
    const adminCookie = cookieStore.get("holidayku_session")?.value;
    const authHeader = req.headers.get("authorization");
    const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.substring(7).trim() : undefined;

    const body = await req.json();
    const { item, is_completed } = body;

    if (!item || !String(item).trim()) {
      return NextResponse.json(
        { status: "error", message: "Nama item checklist wajib diisi." },
        { status: 400 }
      );
    }

    const searchParams = req.nextUrl.searchParams;
    const tripId = searchParams.get("trip_id") || searchParams.get("tripId") || body.trip_id || body.tripId || req.headers.get("x-trip-id") || undefined;
    const token = bearerToken || (tripId && adminCookie ? adminCookie : (memberCookie || adminCookie));

    if (!token) {
      return NextResponse.json(
        { status: "error", message: "Sesi tidak valid atau telah berakhir." },
        { status: 401 }
      );
    }

    const result = await createMemberChecklistWithApi(
      token,
      {
        item: String(item).trim(),
        is_completed: Boolean(is_completed ?? false),
      },
      tripId
    );

    if (!result.success) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal menambahkan checklist pribadi." },
        { status: result.statusCode || 400 }
      );
    }

    return NextResponse.json(
      {
        status: "success",
        message: "Checklist pribadi berhasil ditambahkan.",
        data: result.data,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/member/checklists Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}
