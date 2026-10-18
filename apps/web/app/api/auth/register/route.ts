import { NextRequest, NextResponse } from "next/server";
import { registerWithApi } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, password } = body;

    if (!name || !email || !password) {
      return NextResponse.json(
        { status: "error", message: "Semua field pendaftaran wajib diisi." },
        { status: 400 }
      );
    }

    const regResult = await registerWithApi(name, email, password);

    if (!regResult.success) {
      const isConflict = regResult.error?.toLowerCase().includes("sudah terdaftar");
      return NextResponse.json(
        { status: "error", message: regResult.error || "Gagal melakukan registrasi." },
        { status: isConflict ? 409 : 400 }
      );
    }

    const response = NextResponse.json(
      {
        status: "success",
        message: "Registrasi berhasil. Silakan login dengan akun yang telah dibuat.",
        user: regResult.user,
      },
      { status: 201 }
    );

    // Prevent caching
    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");

    return response;
  } catch (err) {
    console.error("[Register Route Error]", err);
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}
