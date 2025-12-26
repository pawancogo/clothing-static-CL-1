import { prisma } from "@/lib/db/prisma";
import { requireSupplierSession } from "@/lib/auth/supplier-session";
import Link from "next/link";
import { DollarSign, TrendingUp, Calendar, CheckCircle2, Clock, XCircle } from "lucide-react";
import { CommonFilters } from "@/components/admin/CommonFilters";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

type SearchParams = {
  q?: string;
  status?: string;
  page?: string;
};

async function getPayoutStats(organizationId: string) {
  const [totalPayouts, pendingPayouts, completedPayouts, totalRevenue] = await Promise.all([
    prisma.supplierPayout.aggregate({
      where: { organizationId },
      _sum: { amount: true },
      _count: true,
    }),
    prisma.supplierPayout.aggregate({
      where: {
        organizationId,
        status: "PENDING",
      },
      _sum: { amount: true },
      _count: true,
    }),
    prisma.supplierPayout.aggregate({
      where: {
        organizationId,
        status: "COMPLETED",
      },
      _sum: { amount: true },
      _count: true,
    }),
    prisma.order.aggregate({
      where: {
        organizationId,
        paymentStatus: "PAID",
      },
      _sum: { total: true },
    }),
  ]);

  return {
    total: Number(totalPayouts._sum.amount || 0),
    totalCount: totalPayouts._count,
    pending: Number(pendingPayouts._sum.amount || 0),
    pendingCount: pendingPayouts._count,
    completed: Number(completedPayouts._sum.amount || 0),
    completedCount: completedPayouts._count,
    totalRevenue: Number(totalRevenue._sum.total || 0),
  };
}

export default async function SupplierPayoutsPage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams> | SearchParams;
}) {
  const payload = await requireSupplierSession("/supplier/payouts");
  const resolvedSearchParams = searchParams instanceof Promise 
    ? await searchParams 
    : (searchParams || {});

  const page = Math.max(parseInt(resolvedSearchParams.page ?? "1", 10) || 1, 1);
  const pageSize = 20;
  const skip = (page - 1) * pageSize;
  const searchQuery = resolvedSearchParams.q?.trim() || "";
  const statusFilter = resolvedSearchParams.status;

  const where: any = {
    organizationId: payload.organizationId,
  };

  if (searchQuery) {
    where.OR = [
      { transactionId: { contains: searchQuery, mode: "insensitive" } },
    ];
  }

  if (statusFilter) {
    where.status = statusFilter;
  }

  const [payouts, total, stats] = await Promise.all([
    prisma.supplierPayout.findMany({
      where,
      include: {
        _count: {
          select: {
            transactions: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: pageSize,
      skip,
    }),
    prisma.supplierPayout.count({ where }),
    getPayoutStats(payload.organizationId!),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const statusOptions = [
    { value: "PENDING", label: "Pending" },
    { value: "PROCESSING", label: "Processing" },
    { value: "COMPLETED", label: "Completed" },
    { value: "FAILED", label: "Failed" },
    { value: "CANCELLED", label: "Cancelled" },
  ];

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "COMPLETED":
        return CheckCircle2;
      case "PROCESSING":
      case "PENDING":
        return Clock;
      case "FAILED":
      case "CANCELLED":
        return XCircle;
      default:
        return DollarSign;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
            Finance & Payouts
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-gray-900">Payouts</h1>
          <p className="mt-1 text-sm text-gray-600">
            Track your earnings, commissions, and payout history
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-gray-200 bg-white px-5 py-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Total Payouts</p>
              <p className="mt-3 text-3xl font-semibold text-gray-900">
                ₹{stats.total.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </p>
              <p className="mt-1 text-xs text-gray-500">{stats.totalCount} payout{stats.totalCount !== 1 ? 's' : ''}</p>
            </div>
            <DollarSign className="h-8 w-8 text-indigo-600" />
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white px-5 py-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Pending</p>
              <p className="mt-3 text-3xl font-semibold text-gray-900">
                ₹{stats.pending.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </p>
              <p className="mt-1 text-xs text-gray-500">{stats.pendingCount} payout{stats.pendingCount !== 1 ? 's' : ''}</p>
            </div>
            <Clock className="h-8 w-8 text-yellow-600" />
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white px-5 py-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Completed</p>
              <p className="mt-3 text-3xl font-semibold text-gray-900">
                ₹{stats.completed.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </p>
              <p className="mt-1 text-xs text-gray-500">{stats.completedCount} payout{stats.completedCount !== 1 ? 's' : ''}</p>
            </div>
            <CheckCircle2 className="h-8 w-8 text-green-600" />
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white px-5 py-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Total Revenue</p>
              <p className="mt-3 text-3xl font-semibold text-gray-900">
                ₹{stats.totalRevenue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </p>
              <p className="mt-1 text-xs text-gray-500">All time</p>
            </div>
            <TrendingUp className="h-8 w-8 text-indigo-600" />
          </div>
        </div>
      </section>

      <CommonFilters
        total={total}
        searchValue={resolvedSearchParams.q || ""}
        statusValue={statusFilter || ""}
        searchPlaceholder="Search by transaction ID..."
        statusOptions={statusOptions}
        statusLabel="Status"
        showStatusFilter={true}
        resultsPerPage={pageSize}
      />

      <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Period
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Amount
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Orders
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Commission
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Transaction ID
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Processed
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {payouts.map((payout) => {
                const StatusIcon = getStatusIcon(payout.status);
                return (
                  <tr key={payout.id}>
                    <td className="whitespace-nowrap px-6 py-4">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-gray-400" />
                        <div className="text-sm">
                          <p className="font-medium text-gray-900">
                            {new Date(payout.periodStart).toLocaleDateString()}
                          </p>
                          <p className="text-xs text-gray-500">
                            to {new Date(payout.periodEnd).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm font-semibold text-gray-900">
                      ₹{Number(payout.amount).toFixed(2)}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                      {payout.orderCount}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                      ₹{Number(payout.commission).toFixed(2)}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm">
                      <div className="flex items-center gap-2">
                        <StatusIcon className={`h-4 w-4 ${
                          payout.status === "COMPLETED"
                            ? "text-green-600"
                            : payout.status === "FAILED" || payout.status === "CANCELLED"
                            ? "text-red-600"
                            : "text-yellow-600"
                        }`} />
                        <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${
                          payout.status === "COMPLETED"
                            ? "bg-green-100 text-green-800"
                            : payout.status === "FAILED" || payout.status === "CANCELLED"
                            ? "bg-red-100 text-red-800"
                            : payout.status === "PROCESSING"
                            ? "bg-yellow-100 text-yellow-800"
                            : "bg-gray-100 text-gray-800"
                        }`}>
                          {payout.status}
                        </span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                      {payout.transactionId || "-"}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                      {payout.processedAt ? (
                        <div>
                          <p>{new Date(payout.processedAt).toLocaleDateString()}</p>
                          <p className="text-xs text-gray-400">
                            {new Date(payout.processedAt).toLocaleTimeString()}
                          </p>
                        </div>
                      ) : (
                        "-"
                      )}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-medium">
                      <Link
                        href={`/supplier/payouts/${payout.id}`}
                        className="text-indigo-600 hover:text-indigo-900"
                      >
                        View Details
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {payouts.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-sm text-gray-500">
                    No payouts found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="border-t border-gray-200 px-6 py-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-900">
                  {total} payout{total !== 1 ? 's' : ''} total
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Showing {skip + 1}-{Math.min(skip + pageSize, total)} of {total} results
                </p>
              </div>
              <div className="flex gap-2">
                {page > 1 && (
                  <Link
                    href={`/supplier/payouts?page=${page - 1}${resolvedSearchParams.q ? `&q=${resolvedSearchParams.q}` : ''}${statusFilter ? `&status=${statusFilter}` : ''}`}
                    className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Previous
                  </Link>
                )}
                {page < totalPages && (
                  <Link
                    href={`/supplier/payouts?page=${page + 1}${resolvedSearchParams.q ? `&q=${resolvedSearchParams.q}` : ''}${statusFilter ? `&status=${statusFilter}` : ''}`}
                    className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Next
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
