import { prisma } from "@/lib/db/prisma";
import Link from "next/link";
import { Suspense } from "react";
import { CommonFilters } from "@/components/admin/CommonFilters";
import { AdditionalFilters } from "@/components/admin/AdditionalFilters";
import { UsersTable } from "@/components/admin/UsersTable";
import { ADMIN_ROLE_SLUGS } from "@/lib/auth/roles";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

type SearchParams = {
  q?: string;
  status?: string;
  stage?: string;
  org?: string;
  role?: string;
  verified?: string;
  page?: string;
  perPage?: string;
};

const PER_PAGE_OPTIONS = [10, 15, 25, 50, 100];

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams> | SearchParams;
}) {
  const resolvedSearchParams = searchParams instanceof Promise 
    ? await searchParams 
    : (searchParams || {});

  const requestedPage = Math.max(parseInt(resolvedSearchParams.page ?? "1", 10) || 1, 1);
  const parsedPerPage = parseInt(resolvedSearchParams.perPage ?? "", 10);
  const pageSize = PER_PAGE_OPTIONS.includes(parsedPerPage) ? parsedPerPage : 15;
  const searchQuery = resolvedSearchParams.q?.trim() || "";
  const statusFilter = resolvedSearchParams.status;
  const userStatusFilter = resolvedSearchParams.stage;
  const verifiedFilter = resolvedSearchParams.verified;

  // Get platform organization and admin/supplier roles to exclude
  const [platformOrg, adminRoles, supplierRoles] = await Promise.all([
    prisma.organization.findUnique({ where: { slug: "platform" } }),
    prisma.role.findMany({
      where: {
        slug: { in: [...ADMIN_ROLE_SLUGS] },
      },
    }),
    prisma.role.findMany({
      where: {
        slug: { in: ["supplier-owner", "catalog-manager", "order-manager", "support-manager", "finance-manager"] },
      },
    }),
  ]);

  // Build where clause - exclude admins and suppliers (only show customers)
  const where: any = {
    organizationUsers: {
      none: {
        OR: [
          // Exclude admins
          ...(adminRoles.length > 0
            ? [{ roleId: { in: adminRoles.map((role) => role.id) } }]
            : []),
          // Exclude suppliers
          ...(supplierRoles.length > 0
            ? [{ roleId: { in: supplierRoles.map((r) => r.id) } }]
            : []),
        ],
      },
    },
  };

  // Filter by user status (active/blocked)
  if (userStatusFilter === "active") {
    where.deletedAt = null;
  } else if (userStatusFilter === "blocked") {
    where.deletedAt = { not: null };
  }

  if (searchQuery) {
    where.OR = [
      { name: { contains: searchQuery, mode: "insensitive" } },
      { email: { contains: searchQuery, mode: "insensitive" } },
    ];
  }

  if (statusFilter === "verified") {
    where.emailVerified = { not: null };
  } else if (statusFilter === "pending") {
    where.emailVerified = null;
  }


  // Filter by verified status (alternative to status filter)
  if (verifiedFilter === "true") {
    where.emailVerified = { not: null };
  } else if (verifiedFilter === "false") {
    where.emailVerified = null;
  }

  const total = await prisma.user.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(requestedPage, totalPages);
  const skip = (currentPage - 1) * pageSize;

  const users = await prisma.user.findMany({
    where,
    include: {
      organizationUsers: {
        include: {
          organization: true,
          role: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: pageSize,
    skip,
  });

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
            Directory
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-gray-900">
            Platform users
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Manage customer accounts and their information.
          </p>
        </div>
        <Link
          href="/admin/users/new"
          className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-500"
        >
          + Add User
        </Link>
      </header>

      <section className="rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="p-6">
          <CommonFilters
            total={total}
            searchPlaceholder="Search by name or email"
            statusOptions={[
              { value: "verified", label: "Verified" },
              { value: "pending", label: "Pending Verification" },
            ]}
            statusLabel="Verification Status"
            showStatusFilter={true}
            secondaryOptions={[
              { value: "active", label: "Active" },
              { value: "blocked", label: "Blocked" },
            ]}
            secondaryLabel="User Status"
            showSecondaryFilter={true}
            resultsPerPage={pageSize}
          />
          {/* Additional filters for testing */}
          <AdditionalFilters
            orgFilter=""
            roleFilter=""
            verifiedFilter={verifiedFilter || ""}
            allOrganizations={[]}
            allRoles={[]}
          />
        </div>
        <UsersTable
          key={`users-${currentPage}-${resolvedSearchParams.q || ''}-${resolvedSearchParams.status || ''}-${resolvedSearchParams.stage || ''}-${resolvedSearchParams.verified || ''}-${pageSize}`}
          initialUsers={users}
          total={total}
          currentPage={currentPage}
          pageSize={pageSize}
          perPageOptions={PER_PAGE_OPTIONS}
        />
      </section>
    </div>
  );
}


