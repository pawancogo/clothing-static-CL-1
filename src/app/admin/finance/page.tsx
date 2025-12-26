import { prisma } from "@/lib/db/prisma";
import { Suspense } from "react";
import { CommonFilters } from "@/components/admin/CommonFilters";
import { FinanceTable } from "@/components/admin/FinanceTable";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

type SearchParams = {
  q?: string;
  type?: string;
  status?: string;
  org?: string;
  transactionType?: string;
  page?: string;
  perPage?: string;
};

const PER_PAGE_OPTIONS = [10, 15, 25, 50, 100];

export default async function AdminFinancePage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams> | SearchParams;
}) {
  const resolvedSearchParams = searchParams instanceof Promise 
    ? await searchParams 
    : (searchParams || {});

  const type = (resolvedSearchParams.type || 'payouts') as 'payouts' | 'transactions';
  const isPayoutsView = type === 'payouts';
  const requestedPage = Math.max(parseInt(resolvedSearchParams.page ?? "1", 10) || 1, 1);
  const parsedPerPage = parseInt(resolvedSearchParams.perPage ?? "", 10);
  const pageSize = PER_PAGE_OPTIONS.includes(parsedPerPage) ? parsedPerPage : 15;
  const searchQuery = resolvedSearchParams.q?.trim() || "";
  const statusFilter = resolvedSearchParams.status;
  const orgFilter = resolvedSearchParams.org;
  const transactionTypeFilter = resolvedSearchParams.transactionType;

  if (isPayoutsView) {
    const where: any = {};

    if (searchQuery) {
      where.OR = [
        { transactionId: { contains: searchQuery, mode: "insensitive" } },
        { organization: { name: { contains: searchQuery, mode: "insensitive" } } },
        { organization: { slug: { contains: searchQuery, mode: "insensitive" } } },
      ];
    }

    if (statusFilter) {
      where.status = statusFilter;
    }

    if (orgFilter) {
      where.organizationId = orgFilter;
    }

    const total = await prisma.supplierPayout.count({ where });
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const currentPage = Math.min(requestedPage, totalPages);
    const skip = (currentPage - 1) * pageSize;

    const payouts = await prisma.supplierPayout.findMany({
      where,
      include: {
        organization: true,
      },
      orderBy: { createdAt: "desc" },
      take: pageSize,
      skip,
    });

    const statusOptions = [
      { value: "PENDING", label: "Pending" },
      { value: "PROCESSING", label: "Processing" },
      { value: "COMPLETED", label: "Completed" },
      { value: "FAILED", label: "Failed" },
      { value: "CANCELLED", label: "Cancelled" },
    ];

    return (
      <div className="space-y-8">
        <header>
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
            Finance
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-gray-900">
            Supplier Payouts
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Track commissions, disbursements, and ledger movements.
          </p>
        </header>

        <section className="rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="p-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div className="flex-1">
                <CommonFilters
                  total={total}
                  searchPlaceholder="Search by transaction ID, organization"
                  statusOptions={statusOptions}
                  statusLabel="Status"
                  showStatusFilter={true}
                  additionalParams={{ type: 'payouts' }}
                  resultsPerPage={pageSize}
                />
              </div>
              <div className="flex gap-2">
                <a
                  href="/admin/finance?type=payouts"
                  className={`px-3 py-1 text-sm font-medium rounded-lg ${
                    isPayoutsView
                      ? 'bg-indigo-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Payouts
                </a>
                <a
                  href="/admin/finance?type=transactions"
                  className={`px-3 py-1 text-sm font-medium rounded-lg ${
                    !isPayoutsView
                      ? 'bg-indigo-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Transactions
                </a>
              </div>
            </div>
          </div>
          <Suspense
            fallback={
              <div className="px-6 py-10 text-center text-sm text-gray-500">
                Loading payouts...
              </div>
            }
          >
            <FinanceTable
              type="payouts"
              initialData={payouts.map((p) => ({
                id: p.id,
                organization: p.organization
                  ? {
                      id: p.organization.id,
                      name: p.organization.name,
                      slug: p.organization.slug,
                    }
                  : null,
                status: p.status,
                orderCount: p.orderCount,
                periodStart: p.periodStart.toISOString(),
                periodEnd: p.periodEnd.toISOString(),
                createdAt: p.createdAt.toISOString(),
                updatedAt: p.updatedAt.toISOString(),
                processedAt: p.processedAt?.toISOString() || null,
                amount: p.amount.toString(),
                commission: p.commission.toString(),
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
  } else {
    // Transactions
    const where: any = {};

    if (searchQuery) {
      where.OR = [
        { referenceId: { contains: searchQuery, mode: "insensitive" } },
        { description: { contains: searchQuery, mode: "insensitive" } },
      ];
    }

    if (statusFilter) {
      where.status = statusFilter;
    }

    if (transactionTypeFilter) {
      where.type = transactionTypeFilter;
    }

    if (orgFilter) {
      where.organizationId = orgFilter;
    }

    const total = await prisma.transaction.count({ where });
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const currentPage = Math.min(requestedPage, totalPages);
    const skip = (currentPage - 1) * pageSize;

    const transactions = await prisma.transaction.findMany({
      where,
      include: {
        payout: {
          include: {
            organization: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: pageSize,
      skip,
    });

    const statusOptions = [
      { value: "PENDING", label: "Pending" },
      { value: "COMPLETED", label: "Completed" },
      { value: "FAILED", label: "Failed" },
      { value: "CANCELLED", label: "Cancelled" },
    ];

    const transactionTypeOptions = [
      { value: "ORDER_PAYMENT", label: "Order Payment" },
      { value: "COMMISSION", label: "Commission" },
      { value: "PAYOUT", label: "Payout" },
      { value: "REFUND", label: "Refund" },
      { value: "ADJUSTMENT", label: "Adjustment" },
    ];

    return (
      <div className="space-y-8">
        <header>
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
            Finance
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-gray-900">
            Transactions
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Track all financial transactions and ledger movements.
          </p>
        </header>

        <section className="rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="p-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div className="flex-1">
                <CommonFilters
                  total={total}
                  searchPlaceholder="Search by reference ID or description"
                  statusOptions={statusOptions}
                  statusLabel="Status"
                  showStatusFilter={true}
                  secondaryOptions={transactionTypeOptions}
                  secondaryLabel="Type"
                  showSecondaryFilter={true}
                  secondaryParamName="transactionType"
                  additionalParams={{ type: 'transactions' }}
                  resultsPerPage={pageSize}
                />
              </div>
              <div className="flex gap-2">
                <a
                  href="/admin/finance?type=payouts"
                  className={`px-3 py-1 text-sm font-medium rounded-lg ${
                    isPayoutsView
                      ? 'bg-indigo-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Payouts
                </a>
                <a
                  href="/admin/finance?type=transactions"
                  className={`px-3 py-1 text-sm font-medium rounded-lg ${
                    !isPayoutsView
                      ? 'bg-indigo-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Transactions
                </a>
              </div>
            </div>
          </div>
          <Suspense
            fallback={
              <div className="px-6 py-10 text-center text-sm text-gray-500">
                Loading transactions...
              </div>
            }
          >
            <FinanceTable
              type="transactions"
              initialData={transactions.map((t) => ({
                id: t.id,
                type: t.type,
                status: t.status,
                description: t.description,
                referenceId: t.referenceId,
                amount: t.amount.toString(),
                createdAt: t.createdAt.toISOString(),
                updatedAt: t.updatedAt.toISOString(),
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
}
