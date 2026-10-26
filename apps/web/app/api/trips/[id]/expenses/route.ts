import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME } from "@/lib/auth";
import {
  getTripExpensesWithApi,
  createExpenseWithApi,
} from "@/lib/budget";

export const dynamic = "force-dynamic";

export async function GET(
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

    const searchParams = req.nextUrl.searchParams;
    const categoryId = searchParams.get("categoryId") || undefined;

    const result = await getTripExpensesWithApi(sessionCookie.value, id, categoryId);

    if (!result.success) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal memuat daftar pengeluaran." },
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
    console.error("[GET /api/trips/:id/expenses Error]", err);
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
    const { description, budget_category_id, amount, expense_date } = body;

    if (!description || !String(description).trim()) {
      return NextResponse.json(
        { status: "error", message: "Deskripsi pengeluaran wajib diisi." },
        { status: 400 }
      );
    }

    if (!budget_category_id || !String(budget_category_id).trim()) {
      return NextResponse.json(
        { status: "error", message: "Kategori anggaran wajib dipilih." },
        { status: 400 }
      );
    }

    const parsedAmount = Number(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return NextResponse.json(
        { status: "error", message: "Nominal pengeluaran harus lebih besar dari 0." },
        { status: 400 }
      );
    }

    if (!expense_date) {
      return NextResponse.json(
        { status: "error", message: "Tanggal pengeluaran wajib diisi." },
        { status: 400 }
      );
    }

    const result = await createExpenseWithApi(sessionCookie.value, id, {
      description: String(description).trim(),
      budget_category_id: String(budget_category_id).trim(),
      amount: parsedAmount,
      expense_date: String(expense_date).trim(),
      member_id: body.member_id !== undefined ? (body.member_id ? String(body.member_id).trim() : null) : undefined,
    });

    if (!result.success) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal mencatat pengeluaran." },
        { status: result.statusCode || 400 }
      );
    }

    return NextResponse.json(
      {
        status: "success",
        message: result.message || "Pengeluaran berhasil dicatat.",
        data: result.data,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/trips/:id/expenses Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}
