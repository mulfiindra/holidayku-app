import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME } from "@/lib/auth";
import {
  updateBudgetCategoryWithApi,
  deleteBudgetCategoryWithApi,
} from "@/lib/budget";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; categoryId: string }> }
) {
  try {
    const { id, categoryId } = await params;
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME);

    if (!sessionCookie?.value) {
      return NextResponse.json(
        { status: "error", message: "Sesi tidak valid atau telah berakhir." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const payload: { name?: string; allocated_amount?: number; notes?: string | null } = {};

    if (body.name !== undefined) {
      const nameTrimmed = String(body.name).trim();
      if (!nameTrimmed) {
        return NextResponse.json(
          { status: "error", message: "Nama kategori anggaran tidak boleh kosong." },
          { status: 400 }
        );
      }
      payload.name = nameTrimmed;
    }

    if (body.notes !== undefined) {
      payload.notes = body.notes ? String(body.notes).trim() : null;
    }

    if (body.allocated_amount !== undefined) {
      const parsedAllocated = Number(body.allocated_amount);
      if (isNaN(parsedAllocated) || parsedAllocated < 0) {
        return NextResponse.json(
          { status: "error", message: "Alokasi anggaran harus berupa angka positif atau nol." },
          { status: 400 }
        );
      }
      payload.allocated_amount = parsedAllocated;
    }

    const result = await updateBudgetCategoryWithApi(
      sessionCookie.value,
      id,
      categoryId,
      payload
    );

    if (!result.success) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal memperbarui kategori anggaran." },
        { status: result.statusCode || 400 }
      );
    }

    return NextResponse.json({
      status: "success",
      message: result.message || "Kategori anggaran berhasil diperbarui.",
      data: result.data,
    });
  } catch (err) {
    console.error("[PATCH /api/trips/:id/budget-categories/:categoryId Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; categoryId: string }> }
) {
  try {
    const { id, categoryId } = await params;
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME);

    if (!sessionCookie?.value) {
      return NextResponse.json(
        { status: "error", message: "Sesi tidak valid atau telah berakhir." },
        { status: 401 }
      );
    }

    const result = await deleteBudgetCategoryWithApi(sessionCookie.value, id, categoryId);

    if (!result.success) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal menghapus kategori anggaran." },
        { status: result.statusCode || 400 }
      );
    }

    return NextResponse.json({
      status: "success",
      message: result.message || "Kategori anggaran berhasil dihapus.",
    });
  } catch (err) {
    console.error("[DELETE /api/trips/:id/budget-categories/:categoryId Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}
