import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME } from "@/lib/auth";
import {
  getTripBudgetCategoriesWithApi,
  createBudgetCategoryWithApi,
} from "@/lib/budget";

export const dynamic = "force-dynamic";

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

    const result = await getTripBudgetCategoriesWithApi(sessionCookie.value, id);

    if (!result.success) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal memuat kategori anggaran." },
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
    console.error("[GET /api/trips/:id/budget-categories Error]", err);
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
    const { master_budget_category_id, name, allocated_amount, notes } = body;

    const parsedMasterId =
      master_budget_category_id !== undefined && master_budget_category_id !== null
        ? Number(master_budget_category_id)
        : undefined;

    if (!parsedMasterId && (!name || !String(name).trim())) {
      return NextResponse.json(
        { status: "error", message: "Kategori anggaran wajib dipilih." },
        { status: 400 }
      );
    }

    const parsedAllocated = Number(allocated_amount);
    if (isNaN(parsedAllocated) || parsedAllocated < 0) {
      return NextResponse.json(
        { status: "error", message: "Alokasi anggaran harus berupa angka positif atau nol." },
        { status: 400 }
      );
    }

    const result = await createBudgetCategoryWithApi(sessionCookie.value, id, {
      master_budget_category_id: parsedMasterId,
      name: name ? String(name).trim() : undefined,
      allocated_amount: parsedAllocated,
      notes: notes !== undefined ? (notes ? String(notes).trim() : null) : undefined,
    });

    if (!result.success) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal menambahkan kategori anggaran." },
        { status: result.statusCode || 400 }
      );
    }

    return NextResponse.json(
      {
        status: "success",
        message: result.message || "Kategori anggaran berhasil ditambahkan.",
        data: result.data,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/trips/:id/budget-categories Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}
