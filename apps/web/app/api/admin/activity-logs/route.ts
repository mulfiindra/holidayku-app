import { NextRequest } from "next/server";
import { forwardAdminRequest } from "@/lib/admin-server";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  return forwardAdminRequest("/admin/activity-logs", { params: searchParams });
}
