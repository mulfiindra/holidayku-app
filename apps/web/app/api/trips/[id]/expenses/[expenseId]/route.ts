import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME } from "@/lib/auth";
import {
  updateExpenseWithApi,
  deleteExpenseWithApi,
} from "@/lib/budget";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; expenseId: string }> }
) {
  try {
    const { id, expenseId } = await params;
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME);

    if (!sessionCookie?.value) {
      return NextResponse.json(
        { status: "error", message: "Sesi tidak valid atau telah berakhir." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const payload: {
      description?: string;
      budget_category_id?: string;
      amount?: number;
      expense_date?: string;
      member_id?: string | null;
    } = {};

    if (body.description !== undefined) {
      const descTrimmed = String(body.description).trim();
      if (!descTrimmed) {
        return NextResponse.json(
          { status: "error", message: "Deskripsi pengeluaran tidak boleh kosong." },
          { status: 400 }
        );
      }
      payload.description = descTrimmed;
    }

    if (body.budget_category_id !== undefined) {
      payload.budget_category_id = String(body.budget_category_id).trim();
    }

    if (body.amount !== undefined) {
      const parsedAmount = Number(body.amount);
      if (isNaN(parsedAmount) || parsedAmount <= 0) {
        return NextResponse.json(
          { status: "error", message: "Nominal pengeluaran harus lebih besar dari 0." },
          { status: 400 }
        );
      }
      payload.amount = parsedAmount;
    }

    if (body.expense_date !== undefined) {
      payload.expense_date = String(body.expense_date).trim();
    }

    if (body.member_id !== undefined) {
      payload.member_id = body.member_id ? String(body.member_id).trim() : null;
    }

    const result = await updateExpenseWithApi(
      sessionCookie.value,
      id,
      expenseId,
      payload
    );

    if (!result.success) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal memperbarui pengeluaran." },
        { status: result.statusCode || 400 }
      );
    }

    return NextResponse.json({
      status: "success",
      message: result.message || "Pengeluaran berhasil diperbarui.",
      data: result.data,
    });
  } catch (err) {
    console.error("[PATCH /api/trips/:id/expenses/:expenseId Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; expenseId: string }> }
) {
  try {
    const { id, expenseId } = await params;
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME);

    if (!sessionCookie?.value) {
      return NextResponse.json(
        { status: "error", message: "Sesi tidak valid atau telah berakhir." },
        { status: 401 }
      );
    }

    const result = await deleteExpenseWithApi(sessionCookie.value, id, expenseId);

    if (!result.success) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal menghapus pengeluaran." },
        { status: result.statusCode || 400 }
      );
    }

    return NextResponse.json({
      status: "success",
      message: result.message || "Pengeluaran berhasil dihapus.",
    });
  } catch (err) {
    console.error("[DELETE /api/trips/:id/expenses/:expenseId Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}
