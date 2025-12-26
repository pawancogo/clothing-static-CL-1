import { OrgStatus, OnboardingStatus, Prisma } from "@prisma/client";
import Link from "next/link";
import { prisma } from "@/lib/db/prisma";
import { CommonFilters } from "@/components/admin/CommonFilters";
import { Pagination } from "@/components/admin/Pagination";
import { OrganizationActions } from "@/components/admin/OrganizationActions";

export const revalidate = 0;

type SearchParams = {
  q?: string;
  status?: string;
  stage?: string;
  page?: string;
  perPage?: string;
};

const PER_PAGE_OPTIONS = [10, 15, 25, 50, 100];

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

function buildOrganizationWhere(filters: SearchParams) {
  const where: Prisma.OrganizationWhereInput = {};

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

  return where;
}

export default async function AdminOrganizationsPage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams> | SearchParams;
}) {
  // Await searchParams if it's a Promise (Next.js 15+)
  const resolvedSearchParams = searchParams instanceof Promise 
    ? await searchParams 
    : (searchParams || {});

  const filters: SearchParams = {
    q: resolvedSearchParams.q || "",
    status: resolvedSearchParams.status,
    stage: resolvedSearchParams.stage,
  };

  const requestedPage = Math.max(parseInt(resolvedSearchParams.page ?? "1", 10) || 1, 1);
  const parsedPerPage = parseInt(resolvedSearchParams.perPage ?? "", 10);
  const pageSize = PER_PAGE_OPTIONS.includes(parsedPerPage) ? parsedPerPage : 15;

  const where = buildOrganizationWhere(filters);
  const total = await prisma.organization.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(requestedPage, totalPages);
  const skip = (currentPage - 1) * pageSize;

  const organizations = await prisma.organization.findMany({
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
  });

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
            Organizations
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-gray-900">
            All Organizations
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            View and manage all organizations including platform, suppliers, and other entities.
          </p>
        </div>
        <Link
          href="/admin/organizations/new"
          className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-500"
        >
          + Add Organization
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
            secondaryLabel="Onboarding Stage"
            showSecondaryFilter={true}
            resultsPerPage={pageSize}
          />
        </div>
        <div className="overflow-x-auto px-6">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <Th>Name</Th>
                <Th>Status</Th>
                <Th>Onboarding</Th>
                <Th>Owner</Th>
                <Th>Products</Th>
                <Th>Orders</Th>
                <Th>Created</Th>
                <Th>
                  <span className="sr-only">Actions</span>
                </Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {organizations.map((organization) => {
                const owner = organization.users.find(
                  (user) => user.role.slug === "supplier-owner"
                );

                return (
                  <tr key={organization.id} className="align-top">
                    <Td>
                      <Link
                        href={`/admin/organizations/${organization.id}`}
                        className="font-medium text-indigo-700 hover:underline"
                      >
                        {organization.name}
                      </Link>
                      <p className="text-sm text-gray-500">
                        {organization.slug}
                      </p>
                      {organization.city && (
                        <p className="text-xs text-gray-400">
                          {organization.city}, {organization.state}
                        </p>
                      )}
                    </Td>
                    <Td>
                      <StatusBadge
                        label={orgStatusLabels[organization.status]}
                        status={organization.status}
                      />
                    </Td>
                    <Td>
                      <OnboardingBadge status={organization.onboardingStatus} />
                    </Td>
                    <Td>
                      {owner ? (
                        <>
                          <p className="text-sm font-medium text-gray-900">
                            {owner.user.name || owner.user.email}
                          </p>
                          <p className="text-xs text-gray-500">
                            {owner.user.email}
                          </p>
                        </>
                      ) : (
                        <p className="text-xs text-gray-400">
                          No owner assigned
                        </p>
                      )}
                    </Td>
                    <Td>
                      <p className="font-medium text-gray-900">
                        {organization._count.products}
                      </p>
                    </Td>
                    <Td>
                      <p className="font-medium text-gray-900">
                        {organization._count.orders}
                      </p>
                    </Td>
                    <Td>
                      <p className="text-sm text-gray-600">
                        {formatDate(organization.createdAt)}
                      </p>
                      <p className="text-xs text-gray-400">
                        {timeAgo(organization.createdAt)}
                      </p>
                    </Td>
                    <Td>
                      <div className="flex flex-col gap-2">
                        <div className="flex gap-3">
                          <Link
                            href={`/admin/organizations/${organization.id}`}
                            className="text-sm text-indigo-600 hover:text-indigo-500"
                          >
                            View
                          </Link>
                          <Link
                            href={`/admin/organizations/${organization.id}/edit`}
                            className="text-sm text-gray-600 hover:text-gray-900"
                          >
                            Edit
                          </Link>
                        </div>
                        {organization.slug !== "platform" && (
                          <OrganizationActions
                            organizationId={organization.id}
                            onboardingStatus={organization.onboardingStatus}
                            status={organization.status}
                            disabled={false}
                          />
                        )}
                      </div>
                    </Td>
                  </tr>
                );
              })}

              {organizations.length === 0 && (
                <tr>
                  <td
                    colSpan={8}
                    className="py-10 text-center text-sm text-gray-500"
                  >
                    No organizations match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          basePath="/admin/organizations"
          perPage={pageSize}
          perPageOptions={PER_PAGE_OPTIONS}
          totalItems={total}
        />
      </section>
    </div>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th
      scope="col"
      className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500"
    >
      {children}
    </th>
  );
}

function Td({ children }: { children: React.ReactNode }) {
  return <td className="px-4 py-4 text-sm text-gray-700">{children}</td>;
}

function StatusBadge({
  label,
  status,
}: {
  label: string;
  status: OrgStatus;
}) {
  const colors: Record<OrgStatus, string> = {
    PENDING: "bg-amber-50 text-amber-700 ring-amber-600/20",
    ACTIVE: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    SUSPENDED: "bg-rose-50 text-rose-700 ring-rose-600/20",
    REJECTED: "bg-gray-100 text-gray-600 ring-gray-500/20",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${colors[status]}`}
    >
      {label}
    </span>
  );
}

function OnboardingBadge({ status }: { status: OnboardingStatus }) {
  const badgeMap: Record<
    OnboardingStatus,
    { label: string; className: string }
  > = {
    PENDING: {
      label: onboardingLabels.PENDING,
      className: "bg-yellow-50 text-yellow-700 ring-yellow-600/20",
    },
    APPROVED: {
      label: onboardingLabels.APPROVED,
      className: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    },
    REJECTED: {
      label: onboardingLabels.REJECTED,
      className: "bg-rose-50 text-rose-700 ring-rose-600/20",
    },
  };

  const badge = badgeMap[status];

  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${badge.className}`}
    >
      {badge.label}
    </span>
  );
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function timeAgo(date: Date) {
  const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  const delta = Date.now() - date.getTime();
  const minutes = Math.round(delta / (1000 * 60));
  const hours = Math.round(delta / (1000 * 60 * 60));
  const days = Math.round(delta / (1000 * 60 * 60 * 24));

  if (Math.abs(minutes) < 60) {
    return formatter.format(-minutes, "minute");
  }

  if (Math.abs(hours) < 24) {
    return formatter.format(-hours, "hour");
  }

  return formatter.format(-days, "day");
}


