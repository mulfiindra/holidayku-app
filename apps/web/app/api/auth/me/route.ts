import { NextRequest, NextResponse } from "next/server";
import { isSecureRequest, verifySessionWithApi, SESSION_COOKIE_NAME } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const sessionCookie = req.cookies.get(SESSION_COOKIE_NAME);

    if (!sessionCookie?.value) {
      return NextResponse.json(
        { status: "error", message: "Belum terautentikasi." },
        { status: 401 }
      );
    }

    const user = await verifySessionWithApi(sessionCookie.value);

    if (!user) {
      // Invalidate stale cookie
      const res = NextResponse.json(
        { status: "error", message: "Sesi tidak valid atau telah berakhir." },
        { status: 401 }
      );
      res.cookies.set({
        name: SESSION_COOKIE_NAME,
        value: "",
        httpOnly: true,
        secure: isSecureRequest(req.headers),
        sameSite: "lax",
        path: "/",
        maxAge: 0,
        expires: new Date(0),
      });
      res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
      return res;
    }

    const res = NextResponse.json({
      status: "success",
      user,
    });
    res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    return res;
  } catch (err: unknown) {
    if (typeof err === "object" && err !== null && "digest" in err) {
      const digest = String((err as { digest?: unknown }).digest);
      if (digest.startsWith("NEXT_")) {
        throw err;
      }
    }
    console.error("[Auth Me Route Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal server." },
      { status: 500 }
    );
  }
}
