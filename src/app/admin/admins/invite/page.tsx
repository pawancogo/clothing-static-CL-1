import Link from "next/link";
import { prisma } from "@/lib/db/prisma";
import { ADMIN_ROLE_SLUGS } from "@/lib/auth/roles";
import { InviteAdminForm } from "@/components/admin/InviteAdminForm";

export const revalidate = 0;

export default async function InviteAdminPage() {
  const roles = await prisma.role.findMany({
    where: { slug: { in: [...ADMIN_ROLE_SLUGS] } },
    orderBy: { name: "asc" },
  });

  const roleOptions = roles.map((role) => ({
    slug: role.slug,
    name: role.name,
    description: role.description,
  }));

  return (
    <div className="space-y-8">
      <header>
        <Link
          href="/admin/admins"
          className="text-sm font-semibold text-indigo-600 hover:text-indigo-500"
        >
          ← Back to Admins
        </Link>
        <h1 className="mt-4 text-3xl font-semibold text-gray-900">
          Invite Admin
        </h1>
        <p className="mt-2 text-sm text-gray-600">
          Send an invitation to a new administrator. They will receive an email
          with instructions to set up their account.
        </p>
      </header>

      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        {roleOptions.length === 0 ? (
          <div className="space-y-3">
            <p className="text-sm text-gray-600">
              No admin roles are configured. Please run the database seed to
              create default admin roles before inviting new administrators.
            </p>
            <Link
              href="/admin/admins"
              className="inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Back to Admins
            </Link>
          </div>
        ) : (
          <InviteAdminForm roleOptions={roleOptions} />
        )}
      </section>
    </div>
  );
}

