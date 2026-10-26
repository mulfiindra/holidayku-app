import { NextRequest } from "next/server";
import { forwardAdminRequest } from "@/lib/admin-server";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return forwardAdminRequest(`/admin/trips/${id}`);
}
