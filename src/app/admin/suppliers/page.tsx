import { OrgStatus, OnboardingStatus, Prisma } from "@prisma/client";
import Link from "next/link";
import { prisma } from "@/lib/db/prisma";
import { CommonFilters } from "@/components/admin/CommonFilters";
import { SuppliersTable } from "@/components/admin/SuppliersTable";

export const revalidate = 0;

type SearchParams = {
  q?: string;
  status?: string;
  stage?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: string;
};

const orgStatusLabels: Record<OrgStatus, string> = {
  PENDING: "Pending",
  ACTIVE: "Active",
  SUSPENDED: "Suspended",
  REJECTED: "Rejected",
};

const onboardingLabels: Record<OnboardingStatus, string> = {
  PENDING: "Awaiting review",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

const orgStatuses = Object.keys(orgStatusLabels) as OrgStatus[];
const onboardingStatuses = Object.keys(onboardingLabels) as OnboardingStatus[];

function isOrgStatus(value?: string | null): value is OrgStatus {
  return !!value && orgStatuses.includes(value as OrgStatus);
}

function isOnboardingStatus(value?: string | null): value is OnboardingStatus {
  return !!value && onboardingStatuses.includes(value as OnboardingStatus);
}

async function getSuppliers(filters: SearchParams) {
  const where: Prisma.OrganizationWhereInput = {
    // Exclude platform organization (only show suppliers)
    slug: { not: "platform" },
  };
  const page = Math.max(parseInt(filters.page ?? "1", 10) || 1, 1);
  const pageSize = 15;
  const skip = (page - 1) * pageSize;

  if (filters.q) {
    const query = filters.q.trim();
    if (query.length > 0) {
      where.OR = [
        { name: { contains: query, mode: "insensitive" } },
        { slug: { contains: query, mode: "insensitive" } },
        { email: { contains: query, mode: "insensitive" } },
        { phone: { contains: query, mode: "insensitive" } },
      ];
    }
  }

  if (isOrgStatus(filters.status)) {
    where.status = filters.status;
  }

  if (isOnboardingStatus(filters.stage)) {
    where.onboardingStatus = filters.stage;
  }

  if (filters.dateFrom || filters.dateTo) {
    where.createdAt = {};
    if (filters.dateFrom) {
      where.createdAt.gte = new Date(filters.dateFrom);
    }
    if (filters.dateTo) {
      const end = new Date(filters.dateTo);
      end.setHours(23, 59, 59, 999);
      where.createdAt.lte = end;
    }
  }

  const [organizations, counts] = await Promise.all([
    prisma.organization.findMany({
      where,
      include: {
        users: {
          include: {
            user: true,
            role: true,
          },
        },
        _count: {
          select: {
            products: true,
            orders: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: pageSize,
      skip,
    }),
    prisma.organization.count({ where }),
  ]);

  return {
    organizations,
    total: counts,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(counts / pageSize)),
  };
}

export default async function AdminSuppliersPage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams> | SearchParams;
}) {
  const resolvedSearchParams = searchParams instanceof Promise 
    ? await searchParams 
    : (searchParams || {});

  const filters: SearchParams = {
    q: resolvedSearchParams.q || "",
    status: resolvedSearchParams.status,
    stage: resolvedSearchParams.stage,
    dateFrom: resolvedSearchParams.dateFrom,
    dateTo: resolvedSearchParams.dateTo,
  };

  const { organizations, total, page, totalPages } =
    await getSuppliers(filters);

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
            Suppliers
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-gray-900">
            Supplier Directory
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Manage suppliers, track onboarding, approvals, and account status.
          </p>
        </div>
        <Link
          href="/admin/suppliers/new"
          className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-500"
        >
          + Add Supplier
        </Link>
      </header>

      <section className="rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="p-6">
          <CommonFilters
            total={total}
            searchPlaceholder="Search by name, slug, email, phone"
            statusOptions={[
              ...orgStatuses.map((status) => ({
                value: status,
                label: orgStatusLabels[status],
              })),
            ]}
            statusLabel="Status"
            showStatusFilter={true}
            secondaryOptions={[
              ...onboardingStatuses.map((status) => ({
                value: status,
                label: onboardingLabels[status],
              })),
            ]}
            secondaryLabel="Onboarding"
            showSecondaryFilter={true}
            secondaryParamName="stage"
            showDateRange
            savedFiltersKey="admin-suppliers"
          />
        </div>
        <SuppliersTable
          key={`suppliers-${page}-${resolvedSearchParams.q || ''}-${resolvedSearchParams.status || ''}-${resolvedSearchParams.stage || ''}`}
          initialOrganizations={organizations.map((org) => ({
            id: org.id,
            name: org.name,
            slug: org.slug,
            status: org.status,
            onboardingStatus: org.onboardingStatus,
            createdAt: org.createdAt.toISOString(),
            commissionRate: org.commissionRate ? Number(org.commissionRate) : null,
            users: org.users,
            _count: org._count,
          }))}
          total={total}
          currentPage={page}
          pageSize={15}
        />
      </section>
    </div>
  );
}



