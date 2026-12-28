import { NextRequest, NextResponse } from "next/server";
import { authenticateMemberCodeWithApi } from "@/lib/members";
import { isSecureRequest } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const code = body.code || body.member_code;

    if (!code || !String(code).trim()) {
      return NextResponse.json(
        { status: "error", message: "Kode akses wajib diisi." },
        { status: 400 }
      );
    }

    const result = await authenticateMemberCodeWithApi(String(code).trim());

    if (!result.success || !result.token) {
      return NextResponse.json(
        { status: "error", message: result.error || "Kode akses tidak valid atau tidak aktif." },
        { status: result.statusCode || 401 }
      );
    }

    const response = NextResponse.json({
      status: "success",
      message: "Akses member berhasil diverifikasi.",
      token: result.token,
      member: result.member,
      trip: result.trip,
      data: {
        token: result.token,
        member: result.member,
        trip: result.trip,
      },
    });

    // Set cookie for Next.js browser requests
    response.cookies.set("holidayku_member_session", result.token, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60,
      secure: isSecureRequest(req.headers),
    });

    return response;
  } catch (err) {
    console.error("[POST /api/member/auth Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}
