import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getMemberExpensesWithApi, createMemberExpenseWithApi } from "@/lib/members";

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

    const result = await getMemberExpensesWithApi(token, tripId);

    if (!result.success) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal memuat pengeluaran pribadi." },
        { status: result.statusCode || 401 }
      );
    }

    const response = NextResponse.json({
      status: "success",
      count: result.data?.length || 0,
      summary: result.summary,
      expenses: result.data || [],
      data: result.data || [],
    });

    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    return response;
  } catch (err) {
    console.error("[GET /api/member/expenses Error]", err);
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
    const { description, budget_category_id, amount, expense_date } = body;

    if (!description || !String(description).trim()) {
      return NextResponse.json(
        { status: "error", message: "Deskripsi pengeluaran wajib diisi." },
        { status: 400 }
      );
    }

    if (!budget_category_id) {
      return NextResponse.json(
        { status: "error", message: "Kategori anggaran wajib dipilih." },
        { status: 400 }
      );
    }

    if (amount === undefined || isNaN(Number(amount)) || Number(amount) <= 0) {
      return NextResponse.json(
        { status: "error", message: "Nominal pengeluaran harus berupa angka lebih dari 0." },
        { status: 400 }
      );
    }

    if (!expense_date) {
      return NextResponse.json(
        { status: "error", message: "Tanggal transaksi pengeluaran wajib diisi." },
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

    const result = await createMemberExpenseWithApi(
      token,
      {
        description: String(description).trim(),
        budget_category_id,
        amount: Number(amount),
        expense_date,
      },
      tripId
    );

    if (!result.success) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal mencatat pengeluaran." },
        { status: result.statusCode || 400 }
      );
    }

    return NextResponse.json(
      {
        status: "success",
        message: "Pengeluaran pribadi berhasil dicatat.",
        data: result.data,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/member/expenses Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}
