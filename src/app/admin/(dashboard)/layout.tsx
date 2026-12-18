import type { ReactNode } from "react";
import AdminShell from "@/components/admin/AdminShell";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireUser();
  return <AdminShell user={user}>{children}</AdminShell>;
}
