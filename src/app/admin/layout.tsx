import { ReactNode } from "react";
import { redirect } from "next/navigation";
import { verifyToken } from "@/lib/auth/jwt";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminTopbar } from "@/components/admin/AdminTopbar";
import { getAuthTokenFromServer } from "@/lib/auth/server";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { getUserPermissions } from "@/lib/auth/permissions";
import { CommandPalette } from "@/components/admin/CommandPalette";
import { getAccessibleNavItems } from "@/components/admin/nav-access";
import { AdminUserSummary } from "@/components/admin/types";
import { userHasAdminRole } from "@/lib/auth/roles";

export const dynamic = "force-dynamic";

function buildLoginRedirect(reason?: string) {
  const params = new URLSearchParams({ redirectTo: "/admin" });
  if (reason) {
    params.set("reason", reason);
  }
  return `/auth/login?${params.toString()}`;
}

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const token = await getAuthTokenFromServer();

  if (!token) {
    redirect(buildLoginRedirect("unauthenticated"));
  }

  const payload = verifyToken(token);

  if (!payload) {
    redirect(buildLoginRedirect("session_expired"));
  }

  if (!userHasAdminRole(payload.roles)) {
    redirect(buildLoginRedirect("forbidden"));
  }

  if (!payload.emailVerified) {
    redirect(`/auth/verify?email=${encodeURIComponent(payload.email)}&type=admin`);
  }

  // Get user permissions for role-based navigation
  const permissions = await getUserPermissions(payload.userId);

  const user: AdminUserSummary = {
    name: payload.name ?? null,
    email: payload.email,
    roles: payload.roles,
    permissions,
  };

  const accessibleNavItems = getAccessibleNavItems(user);

  return (
    <DashboardShell
      sidebar={<AdminSidebar user={user} />}
      topbar={<AdminTopbar userName={user.name || user.email} />}
      mobileNavItems={accessibleNavItems}
    >
      <>
      {children}
        <CommandPalette userName={user.name || user.email} items={accessibleNavItems} />
      </>
    </DashboardShell>
  );
}


