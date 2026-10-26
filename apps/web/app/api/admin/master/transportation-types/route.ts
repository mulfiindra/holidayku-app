import { NextRequest } from "next/server";
import { forwardAdminRequest } from "@/lib/admin-server";

export async function GET() {
  return forwardAdminRequest("/admin/master/transportation-types");
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  return forwardAdminRequest("/admin/master/transportation-types", {
    method: "POST",
    body,
  });
}
