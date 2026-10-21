import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function POST() {
  try {
    const cookieStore = await cookies();
    cookieStore.delete("holidayku_member_session");

    const response = NextResponse.json({
      status: "success",
      message: "Logout member berhasil.",
    });

    response.cookies.delete("holidayku_member_session");
    return response;
  } catch (err) {
    console.error("[POST /api/member/logout Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}
