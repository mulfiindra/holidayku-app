import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import DashboardShell from "@/components/dashboard/DashboardShell";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login?session_cleared=1");
  }

  if (user.role === "app_admin") {
    redirect("/admin");
  }

  return <DashboardShell user={user}>{children}</DashboardShell>;
}
