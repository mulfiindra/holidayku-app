import { NextRequest } from "next/server";
import { forwardAdminRequest } from "@/lib/admin-server";

export async function GET() {
  return forwardAdminRequest("/admin/overview");
}
