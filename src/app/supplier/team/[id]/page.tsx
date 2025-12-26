import { prisma } from "@/lib/db/prisma";
import { requireSupplierSession } from "@/lib/auth/supplier-session";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TeamMemberForm } from "@/components/supplier/TeamMemberForm";

const SUPPLIER_ROLE_SLUGS = [
  "supplier-owner",
  "catalog-manager",
  "order-manager",
  "support-manager",
  "finance-manager",
];

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function TeamMemberPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const payload = await requireSupplierSession("/supplier/team");
  const { id } = await params;

  const membership = await prisma.organizationUser.findFirst({
    where: {
      id,
      organizationId: payload.organizationId,
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
        },
      },
      role: true,
    },
  });

  if (!membership) {
    return (
      <div className="space-y-8">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
          <p className="text-sm font-medium text-red-800">Team member not found</p>
        </div>
        <Link href="/supplier/team">
          <Button variant="outline">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Team
          </Button>
        </Link>
      </div>
    );
  }

  const roles = await prisma.role.findMany({
    where: {
      slug: { in: SUPPLIER_ROLE_SLUGS },
    },
    orderBy: { name: "asc" },
  });

  return (
    <div className="space-y-8">
      <section>
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
          Team Management
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-gray-900">
          {membership.user.name || membership.user.email}
        </h1>
        <p className="mt-1 text-sm text-gray-600">{membership.user.email}</p>
      </section>

      <TeamMemberForm
        membership={{
          id: membership.id,
          roleId: membership.roleId,
          status: membership.status,
        }}
        roles={roles.map((role) => ({
          id: role.id,
          name: role.name,
        }))}
      />
    </div>
  );
}

