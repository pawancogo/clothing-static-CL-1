import { prisma } from "@/lib/db/prisma";
import { Suspense } from "react";
import { CommonFilters } from "@/components/admin/CommonFilters";
import { OrdersTable } from "@/components/admin/OrdersTable";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

type SearchParams = {
  q?: string;
  status?: string;
  paymentStatus?: string;
  fulfillmentStatus?: string;
  org?: string;
  user?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: string;
  perPage?: string;
};

const PER_PAGE_OPTIONS = [10, 15, 25, 50, 100];

export default async function AdminOrdersPage({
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
  const paymentStatusFilter = resolvedSearchParams.paymentStatus;
  const fulfillmentStatusFilter = resolvedSearchParams.fulfillmentStatus;
  const orgFilter = resolvedSearchParams.org;
  const userFilter = resolvedSearchParams.user;
  const dateFrom = resolvedSearchParams.dateFrom;
  const dateTo = resolvedSearchParams.dateTo;

  const where: any = {};

  if (searchQuery) {
    where.OR = [
      { orderNumber: { contains: searchQuery, mode: "insensitive" } },
      { user: { email: { contains: searchQuery, mode: "insensitive" } } },
      { user: { name: { contains: searchQuery, mode: "insensitive" } } },
    ];
  }

  if (statusFilter) {
    where.status = statusFilter;
  }

  if (paymentStatusFilter) {
    where.paymentStatus = paymentStatusFilter;
  }

  if (fulfillmentStatusFilter) {
    where.fulfillmentStatus = fulfillmentStatusFilter;
  }

  if (orgFilter) {
    where.organizationId = orgFilter;
  }

  if (userFilter) {
    where.userId = userFilter;
  }

  if (dateFrom || dateTo) {
    where.createdAt = {};
    if (dateFrom) {
      where.createdAt.gte = new Date(dateFrom);
    }
    if (dateTo) {
      const end = new Date(dateTo);
      end.setHours(23, 59, 59, 999);
      where.createdAt.lte = end;
    }
  }

  const total = await prisma.order.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(requestedPage, totalPages);
  const skip = (currentPage - 1) * pageSize;

  const orders = await prisma.order.findMany({
    where,
    include: {
      organization: true,
      user: true,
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
    { value: "CONFIRMED", label: "Confirmed" },
    { value: "PROCESSING", label: "Processing" },
    { value: "SHIPPED", label: "Shipped" },
    { value: "DELIVERED", label: "Delivered" },
    { value: "CANCELLED", label: "Cancelled" },
    { value: "REFUNDED", label: "Refunded" },
  ];

  const paymentStatusOptions = [
    { value: "PENDING", label: "Pending" },
    { value: "PAID", label: "Paid" },
    { value: "FAILED", label: "Failed" },
    { value: "REFUNDED", label: "Refunded" },
    { value: "PARTIALLY_REFUNDED", label: "Partially Refunded" },
  ];

  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
          Operations
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-gray-900">
          Orders
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Monitor fulfillment, payment, and supplier assignment.
        </p>
      </header>

      <section className="rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="p-6">
          <CommonFilters
            total={total}
            searchPlaceholder="Search by order number, customer email or name"
            statusOptions={statusOptions}
            statusLabel="Order Status"
            showStatusFilter={true}
            secondaryOptions={paymentStatusOptions}
            secondaryLabel="Payment Status"
            showSecondaryFilter={true}
            secondaryParamName="paymentStatus"
            showDateRange
            savedFiltersKey="admin-orders"
            resultsPerPage={pageSize}
          />
        </div>
        <Suspense
          fallback={
            <div className="px-6 py-10 text-center text-sm text-gray-500">
              Loading orders...
            </div>
          }
        >
          <OrdersTable
            initialOrders={orders.map((o) => ({
              ...o,
              createdAt: o.createdAt.toISOString(),
              updatedAt: o.updatedAt.toISOString(),
              shippedAt: o.shippedAt?.toISOString() || null,
              deliveredAt: o.deliveredAt?.toISOString() || null,
              cancelledAt: o.cancelledAt?.toISOString() || null,
              subtotal: o.subtotal.toString(),
              tax: o.tax.toString(),
              shipping: o.shipping.toString(),
              discount: o.discount.toString(),
              total: o.total.toString(),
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
