import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SESSION_COOKIE_NAME } from "@/lib/auth";

const API_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

export async function forwardAdminRequest(
  path: string,
  options: {
    method?: string;
    body?: any;
    params?: URLSearchParams;
  } = {}
) {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME);

    if (!sessionCookie?.value) {
      return NextResponse.json(
        { status: "error", message: "Sesi tidak valid atau telah berakhir." },
        { status: 401 }
      );
    }

    const token = sessionCookie.value;
    const queryStr = options.params ? `?${options.params.toString()}` : "";
    const url = `${API_URL}${path}${queryStr}`;

    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
    };

    if (options.body) {
      headers["Content-Type"] = "application/json";
    }

    const res = await fetch(url, {
      method: options.method || "GET",
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
      cache: "no-store",
    });

    const data = await res.json().catch(() => ({}));
    const response = NextResponse.json(data, { status: res.status });
    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    return response;
  } catch (err) {
    console.error(`[Admin Proxy Error: ${path}]`, err);
    return NextResponse.json(
      { status: "error", message: "Gagal terhubung ke server backend API." },
      { status: 500 }
    );
  }
}
