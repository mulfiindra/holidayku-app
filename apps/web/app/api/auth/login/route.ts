import { NextRequest, NextResponse } from "next/server";
import { authenticateWithApi, isSecureRequest, SESSION_COOKIE_NAME } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { status: "error", message: "Email dan password wajib diisi." },
        { status: 400 }
      );
    }

    const authResult = await authenticateWithApi(email, password);

    if (!authResult.success || !authResult.token || !authResult.user) {
      return NextResponse.json(
        { status: "error", message: authResult.error || "Email atau password salah." },
        { status: 401 }
      );
    }

    const response = NextResponse.json({
      status: "success",
      message: "Login berhasil.",
      user: authResult.user,
    });

    // Set HttpOnly, SameSite=Lax, Secure (prod or HTTPS proxy/Cloudflare Tunnel) session cookie
    response.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: authResult.token,
      httpOnly: true,
      secure: isSecureRequest(req.headers),
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60, // 7 days
    });

    // Prevent caching of login response
    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");

    return response;
  } catch (err) {
    console.error("[Login Route Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}
