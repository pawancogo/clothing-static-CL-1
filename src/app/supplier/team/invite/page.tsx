import { prisma } from "@/lib/db/prisma";
import { requireSupplierSession } from "@/lib/auth/supplier-session";
import { TeamInviteForm } from "@/components/supplier/TeamInviteForm";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

const SUPPLIER_ROLE_SLUGS = [
  "supplier-owner",
  "catalog-manager",
  "order-manager",
  "support-manager",
  "finance-manager",
];

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function InviteTeamMemberPage() {
  await requireSupplierSession("/supplier/team/invite");

  const roles = await prisma.role.findMany({
    where: {
      slug: { in: SUPPLIER_ROLE_SLUGS },
    },
    orderBy: { name: "asc" },
  });

  if (roles.length === 0) {
    return (
      <div className="space-y-8">
        <div className="rounded-2xl border border-yellow-200 bg-yellow-50 p-6">
          <p className="text-sm font-medium text-yellow-800">
            No supplier roles available. Please ask an administrator to configure supplier roles.
          </p>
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

  return (
    <div className="space-y-8">
      <section>
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
          Team Management
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-gray-900">Invite Team Member</h1>
        <p className="mt-1 text-sm text-gray-600">
          Send an invitation to add a collaborator to your organization.
        </p>
      </section>

      <TeamInviteForm
        roles={roles.map((role) => ({
          id: role.id,
          name: role.name,
          slug: role.slug,
        }))}
      />
    </div>
  );
}

