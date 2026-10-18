import { NextRequest, NextResponse } from "next/server";

const API_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ filename: string }> }
) {
  try {
    const { filename } = await params;
    const res = await fetch(`${API_URL}/uploads/avatars/${encodeURIComponent(filename)}`, {
      cache: "no-store",
    });

    if (!res.ok) {
      return new NextResponse("Foto profil tidak ditemukan.", { status: 404 });
    }

    const contentType = res.headers.get("content-type") || "image/jpeg";
    const arrayBuffer = await res.arrayBuffer();

    return new NextResponse(arrayBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch (err) {
    console.error("[Avatar Proxy Error]", err);
    return new NextResponse("Gagal memuat foto profil.", { status: 500 });
  }
}
