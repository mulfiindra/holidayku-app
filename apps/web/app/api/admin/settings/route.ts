import { NextRequest } from "next/server";
import { forwardAdminRequest } from "@/lib/admin-server";

export async function GET() {
  return forwardAdminRequest("/admin/settings");
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  return forwardAdminRequest("/admin/settings", {
    method: "PUT",
    body,
  });
}
