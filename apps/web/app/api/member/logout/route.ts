import { NextRequest, NextResponse } from "next/server";
import { destroyMemberSessionOnApi } from "@/lib/members";
import { isSecureRequest } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const memberCookie = req.cookies.get("holidayku_member_session");

    if (memberCookie?.value) {
      await destroyMemberSessionOnApi(memberCookie.value);
    }

    const response = NextResponse.json({
      status: "success",
      message: "Logout member berhasil.",
    });

    response.cookies.set("holidayku_member_session", "", {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      maxAge: 0,
      expires: new Date(0),
      secure: isSecureRequest(req.headers),
    });

    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    return response;
  } catch (err) {
    console.error("[POST /api/member/logout Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}
