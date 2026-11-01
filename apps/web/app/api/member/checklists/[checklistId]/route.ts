import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { updateMemberChecklistWithApi, deleteMemberChecklistWithApi } from "@/lib/members";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ checklistId: string }> }
) {
  try {
    const { checklistId } = await params;
    const cookieStore = await cookies();
    const memberCookie = cookieStore.get("holidayku_member_session")?.value;
    const adminCookie = cookieStore.get("holidayku_session")?.value;
    const authHeader = req.headers.get("authorization");
    const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.substring(7).trim() : undefined;

    const body = await req.json();
    const searchParams = req.nextUrl.searchParams;
    const tripId = searchParams.get("trip_id") || searchParams.get("tripId") || body.trip_id || body.tripId || req.headers.get("x-trip-id") || undefined;
    const token = bearerToken || (tripId && adminCookie ? adminCookie : (memberCookie || adminCookie));

    if (!token) {
      return NextResponse.json(
        { status: "error", message: "Sesi tidak valid atau telah berakhir." },
        { status: 401 }
      );
    }

    const result = await updateMemberChecklistWithApi(token, checklistId, body, tripId);

    if (!result.success) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal memperbarui checklist." },
        { status: result.statusCode || 400 }
      );
    }

    return NextResponse.json({
      status: "success",
      message: "Checklist berhasil diperbarui.",
      data: result.data,
    });
  } catch (err) {
    console.error("[PATCH /api/member/checklists/:checklistId Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ checklistId: string }> }
) {
  try {
    const { checklistId } = await params;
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

    const result = await deleteMemberChecklistWithApi(token, checklistId, tripId);

    if (!result.success) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal menghapus checklist." },
        { status: result.statusCode || 400 }
      );
    }

    return NextResponse.json({
      status: "success",
      message: "Checklist berhasil dihapus.",
    });
  } catch (err) {
    console.error("[DELETE /api/member/checklists/:checklistId Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}
