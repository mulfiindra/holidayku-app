import { NextRequest, NextResponse } from "next/server";
import { destroySessionOnApi, isSecureRequest, SESSION_COOKIE_NAME } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const sessionCookie = req.cookies.get(SESSION_COOKIE_NAME);

    if (sessionCookie?.value) {
      // Invalidate session on the backend Elysia server
      await destroySessionOnApi(sessionCookie.value);
    }

    const response = NextResponse.json({
      status: "success",
      message: "Logout berhasil.",
    });

    // Delete session cookie with proper matching attributes
    response.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: "",
      httpOnly: true,
      secure: isSecureRequest(req.headers),
      sameSite: "lax",
      path: "/",
      maxAge: 0,
      expires: new Date(0),
    });

    // Enforce strict cache control to prevent cached states
    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0");
    response.headers.set("Pragma", "no-cache");
    response.headers.set("Expires", "0");

    return response;
  } catch (err) {
    console.error("[Logout Route Error]", err);
    return NextResponse.json(
      { status: "error", message: "Gagal memproses logout." },
      { status: 500 }
    );
  }
}
