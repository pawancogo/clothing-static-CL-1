import { prisma } from "@/lib/db/prisma";
import { Suspense } from "react";
import { CommonFilters } from "@/components/admin/CommonFilters";
import { ReturnsTable } from "@/components/admin/ReturnsTable";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

type SearchParams = {
  q?: string;
  status?: string;
  refundStatus?: string;
  org?: string;
  user?: string;
  page?: string;
  perPage?: string;
};

const PER_PAGE_OPTIONS = [10, 15, 25, 50, 100];

export default async function AdminReturnsPage({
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
  const refundStatusFilter = resolvedSearchParams.refundStatus;
  const orgFilter = resolvedSearchParams.org;
  const userFilter = resolvedSearchParams.user;

  const where: any = {};

  if (searchQuery) {
    where.OR = [
      { returnNumber: { contains: searchQuery, mode: "insensitive" } },
      { order: { orderNumber: { contains: searchQuery, mode: "insensitive" } } },
      { user: { email: { contains: searchQuery, mode: "insensitive" } } },
      { user: { name: { contains: searchQuery, mode: "insensitive" } } },
    ];
  }

  if (statusFilter) {
    where.status = statusFilter;
  }

  if (refundStatusFilter) {
    where.refundStatus = refundStatusFilter;
  }

  if (orgFilter) {
    where.organizationId = orgFilter;
  }

  if (userFilter) {
    where.userId = userFilter;
  }

  const total = await prisma.return.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(requestedPage, totalPages);
  const skip = (currentPage - 1) * pageSize;

  const returns = await prisma.return.findMany({
    where,
    include: {
      order: {
        include: {
          user: true,
        },
      },
      organization: true,
      items: {
        include: {
          orderItem: true,
        },
      },
      _count: {
        select: {
          items: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: pageSize,
    skip,
  });

  const statusOptions = [
    { value: "PENDING", label: "Pending" },
    { value: "APPROVED", label: "Approved" },
    { value: "REJECTED", label: "Rejected" },
    { value: "PICKUP_SCHEDULED", label: "Pickup Scheduled" },
    { value: "PICKED_UP", label: "Picked Up" },
    { value: "RECEIVED", label: "Received" },
    { value: "PROCESSING", label: "Processing" },
    { value: "REFUNDED", label: "Refunded" },
    { value: "CANCELLED", label: "Cancelled" },
  ];

  const refundStatusOptions = [
    { value: "PENDING", label: "Pending" },
    { value: "PROCESSING", label: "Processing" },
    { value: "COMPLETED", label: "Completed" },
    { value: "FAILED", label: "Failed" },
  ];

  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
          Post-purchase
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-gray-900">
          Returns & Refunds
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Track customer issues, supplier approvals, and resolution steps.
        </p>
      </header>

      <section className="rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="p-6">
          <CommonFilters
            total={total}
            searchPlaceholder="Search by return number, order number, or customer"
            statusOptions={statusOptions}
            statusLabel="Return Status"
            showStatusFilter={true}
            secondaryOptions={refundStatusOptions}
            secondaryLabel="Refund Status"
            showSecondaryFilter={true}
            secondaryParamName="refundStatus"
            resultsPerPage={pageSize}
          />
        </div>
        <Suspense
          fallback={
            <div className="px-6 py-10 text-center text-sm text-gray-500">
              Loading returns...
            </div>
          }
        >
          <ReturnsTable
            initialReturns={returns.map((r) => ({
              id: r.id,
              returnNumber: r.returnNumber,
              status: r.status,
              refundStatus: r.refundStatus,
              refundAmount: r.refundAmount?.toString() || null,
              createdAt: r.createdAt.toISOString(),
              order: {
                id: r.order.id,
                orderNumber: r.order.orderNumber,
                user: {
                  id: r.order.user.id,
                  name: r.order.user.name,
                  email: r.order.user.email,
                },
              },
              organization: r.organization
                ? {
                    id: r.organization.id,
                    name: r.organization.name,
                    slug: r.organization.slug,
                  }
                : null,
              _count: {
                items: r._count.items,
              },
            }))}
            total={total}
            currentPage={currentPage}
            pageSize={pageSize}
            perPageOptions={PER_PAGE_OPTIONS}
          />
        </Suspense>
      </section>
    </div>
  );
}
