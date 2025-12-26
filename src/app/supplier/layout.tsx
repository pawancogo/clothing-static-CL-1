import { ReactNode } from "react";
import { SupplierSidebar } from "@/components/supplier/SupplierSidebar";
import { SupplierTopbar } from "@/components/supplier/SupplierTopbar";
import { prisma } from "@/lib/db/prisma";
import { requireSupplierSession } from "@/lib/auth/supplier-session";
import { SUPPLIER_NAV_ITEMS } from "@/components/supplier/nav-items";
import { DashboardShell } from "@/components/dashboard/DashboardShell";

interface SupplierLayoutProps {
  children: ReactNode;
}

export default async function SupplierLayout({ children }: SupplierLayoutProps) {
  const payload = await requireSupplierSession("/supplier");

  const organization = payload.organizationId
    ? await prisma.organization.findUnique({
        where: { id: payload.organizationId },
        select: {
          id: true,
          name: true,
          slug: true,
          logo: true,
        },
      })
    : null;

  const user = {
    name: payload.name,
    email: payload.email,
  };

  return (
    <DashboardShell
      sidebar={<SupplierSidebar />}
      topbar={<SupplierTopbar user={user} organization={organization} />}
      mobileNavItems={SUPPLIER_NAV_ITEMS}
    >
      {children}
    </DashboardShell>
  );
}

