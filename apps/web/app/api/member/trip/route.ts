import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getMemberTripWithApi } from "@/lib/members";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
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

    const result = await getMemberTripWithApi(token);

    if (!result.success || !result.data) {
      return NextResponse.json(
        { status: "error", message: result.error || "Gagal memuat detail perjalanan." },
        { status: result.statusCode || 401 }
      );
    }

    const response = NextResponse.json({
      status: "success",
      data: result.data,
    });

    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    return response;
  } catch (err) {
    console.error("[GET /api/member/trip Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}
