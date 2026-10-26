import { NextRequest } from "next/server";
import { forwardAdminRequest } from "@/lib/admin-server";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();
  return forwardAdminRequest(`/admin/master/transportation-types/${id}`, {
    method: "PUT",
    body,
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return forwardAdminRequest(`/admin/master/transportation-types/${id}`, {
    method: "DELETE",
  });
}
