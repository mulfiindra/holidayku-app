import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME } from "@/lib/auth";
import {
  updateChecklistItemWithApi,
  deleteChecklistItemWithApi,
} from "@/lib/checklists";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; checklistId: string }> }
) {
  try {
    const { id, checklistId } = await params;
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME);

    if (!sessionCookie?.value) {
      return NextResponse.json(
        { status: "error", message: "Sesi tidak valid atau telah berakhir." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const payload: { item?: string; is_completed?: boolean } = {};

    if (body.item !== undefined) {
      const itemTrimmed = String(body.item).trim();
      if (!itemTrimmed) {
        return NextResponse.json(
          { status: "error", message: "Nama item checklist tidak boleh kosong." },
          { status: 400 }
        );
      }
      payload.item = itemTrimmed;
    }

    if (body.is_completed !== undefined) {
      payload.is_completed = Boolean(body.is_completed);
    }

    const result = await updateChecklistItemWithApi(
      sessionCookie.value,
      id,
      checklistId,
      payload
    );

    if (!result.success) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal memperbarui item checklist." },
        { status: result.statusCode || 400 }
      );
    }

    return NextResponse.json({
      status: "success",
      message: result.message || "Item checklist berhasil diperbarui.",
      data: result.data,
    });
  } catch (err) {
    console.error("[PATCH /api/trips/:id/checklists/:checklistId Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; checklistId: string }> }
) {
  try {
    const { id, checklistId } = await params;
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME);

    if (!sessionCookie?.value) {
      return NextResponse.json(
        { status: "error", message: "Sesi tidak valid atau telah berakhir." },
        { status: 401 }
      );
    }

    const result = await deleteChecklistItemWithApi(sessionCookie.value, id, checklistId);

    if (!result.success) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal menghapus item checklist." },
        { status: result.statusCode || 400 }
      );
    }

    return NextResponse.json({
      status: "success",
      message: result.message || "Item checklist berhasil dihapus.",
    });
  } catch (err) {
    console.error("[DELETE /api/trips/:id/checklists/:checklistId Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}
