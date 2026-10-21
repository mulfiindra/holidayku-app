import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { updateMemberExpenseWithApi, deleteMemberExpenseWithApi } from "@/lib/members";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ expenseId: string }> }
) {
  try {
    const { expenseId } = await params;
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
    const result = await updateMemberExpenseWithApi(token, expenseId, body);

    if (!result.success) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal memperbarui pengeluaran." },
        { status: result.statusCode || 400 }
      );
    }

    return NextResponse.json({
      status: "success",
      message: "Pengeluaran berhasil diperbarui.",
      data: result.data,
    });
  } catch (err) {
    console.error("[PATCH /api/member/expenses/:expenseId Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ expenseId: string }> }
) {
  try {
    const { expenseId } = await params;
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

    const result = await deleteMemberExpenseWithApi(token, expenseId);

    if (!result.success) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal menghapus pengeluaran." },
        { status: result.statusCode || 400 }
      );
    }

    return NextResponse.json({
      status: "success",
      message: "Pengeluaran berhasil dihapus.",
    });
  } catch (err) {
    console.error("[DELETE /api/member/expenses/:expenseId Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}
