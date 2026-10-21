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
    const cookieToken = cookieStore.get("holidayku_member_session")?.value;
    const authHeader = req.headers.get("authorization");
    const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.substring(7).trim() : undefined;
    const token = bearerToken || cookieToken;

    if (!token) {
      return NextResponse.json(
        { status: "error", message: "Sesi member tidak valid atau telah berakhir." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const result = await updateMemberChecklistWithApi(token, checklistId, body);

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
    const cookieToken = cookieStore.get("holidayku_member_session")?.value;
    const authHeader = req.headers.get("authorization");
    const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.substring(7).trim() : undefined;
    const token = bearerToken || cookieToken;

    if (!token) {
      return NextResponse.json(
        { status: "error", message: "Sesi member tidak valid atau telah berakhir." },
        { status: 401 }
      );
    }

    const result = await deleteMemberChecklistWithApi(token, checklistId);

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
