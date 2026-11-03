import { NextRequest } from "next/server";
import { forwardAdminRequest } from "@/lib/admin-server";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  let body = undefined;
  try {
    body = await req.json();
  } catch {
    // Body is optional
  }
  return forwardAdminRequest(`/admin/users/${encodeURIComponent(id)}/block`, {
    method: "POST",
    body,
  });
}

