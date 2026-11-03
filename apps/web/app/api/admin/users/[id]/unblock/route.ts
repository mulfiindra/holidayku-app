import { NextRequest } from "next/server";
import { forwardAdminRequest } from "@/lib/admin-server";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return forwardAdminRequest(`/admin/users/${encodeURIComponent(id)}/unblock`, {
    method: "POST",
  });
}

