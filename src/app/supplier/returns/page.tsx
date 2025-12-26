import { prisma } from "@/lib/db/prisma";
import { requireSupplierSession } from "@/lib/auth/supplier-session";
import Link from "next/link";
import { RotateCcw, AlertCircle, CheckCircle2, Clock, XCircle } from "lucide-react";
import { CommonFilters } from "@/components/admin/CommonFilters";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

type SearchParams = {
  q?: string;
  status?: string;
  page?: string;
};

export default async function SupplierReturnsPage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams> | SearchParams;
}) {
  const payload = await requireSupplierSession("/supplier/returns");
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
      { returnNumber: { contains: searchQuery, mode: "insensitive" } },
      { order: { orderNumber: { contains: searchQuery, mode: "insensitive" } } },
      { reason: { contains: searchQuery, mode: "insensitive" } },
    ];
  }

  if (statusFilter) {
    where.status = statusFilter;
  }

  const [returns, total] = await Promise.all([
    prisma.return.findMany({
      where,
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            total: true,
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        items: {
          take: 1,
          include: {
            product: {
              select: {
                name: true,
              },
            },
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
    }),
    prisma.return.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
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

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "REFUNDED":
        return CheckCircle2;
      case "APPROVED":
      case "RECEIVED":
      case "PROCESSING":
        return Clock;
      case "REJECTED":
      case "CANCELLED":
        return XCircle;
      default:
        return AlertCircle;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "REFUNDED":
        return "bg-green-100 text-green-800";
      case "APPROVED":
      case "RECEIVED":
      case "PROCESSING":
        return "bg-blue-100 text-blue-800";
      case "REJECTED":
      case "CANCELLED":
        return "bg-red-100 text-red-800";
      case "PICKUP_SCHEDULED":
      case "PICKED_UP":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
            Returns Management
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-gray-900">Returns</h1>
          <p className="mt-1 text-sm text-gray-600">
            Manage customer return requests and refunds
          </p>
        </div>
      </div>

      <CommonFilters
        total={total}
        searchValue={resolvedSearchParams.q || ""}
        statusValue={statusFilter || ""}
        searchPlaceholder="Search by return number, order number, or reason..."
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
                  Return Number
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Order
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Customer
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Items
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Reason
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Refund Amount
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Created
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {returns.map((returnRequest) => {
                const StatusIcon = getStatusIcon(returnRequest.status);
                return (
                  <tr key={returnRequest.id}>
                    <td className="whitespace-nowrap px-6 py-4">
                      <Link
                        href={`/supplier/returns/${returnRequest.id}`}
                        className="text-sm font-semibold text-indigo-600 hover:text-indigo-900"
                      >
                        {returnRequest.returnNumber}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <Link
                        href={`/supplier/orders/${returnRequest.order.id}`}
                        className="text-sm text-indigo-600 hover:text-indigo-900"
                      >
                        {returnRequest.order.orderNumber}
                      </Link>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">
                        {returnRequest.user.name || "N/A"}
                      </div>
                      <div className="text-xs text-gray-500">{returnRequest.user.email}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {returnRequest.items[0]?.product.name}
                      {returnRequest._count.items > 1 && (
                        <span className="text-gray-400"> +{returnRequest._count.items - 1} more</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      <span className="truncate max-w-xs block" title={returnRequest.reason}>
                        {returnRequest.reason.substring(0, 50)}
                        {returnRequest.reason.length > 50 ? "..." : ""}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm font-semibold text-gray-900">
                      {returnRequest.refundAmount 
                        ? `₹${Number(returnRequest.refundAmount).toFixed(2)}`
                        : "-"}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm">
                      <div className="flex items-center gap-2">
                        <StatusIcon className={`h-4 w-4 ${
                          returnRequest.status === "REFUNDED"
                            ? "text-green-600"
                            : returnRequest.status === "REJECTED" || returnRequest.status === "CANCELLED"
                            ? "text-red-600"
                            : "text-blue-600"
                        }`} />
                        <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${getStatusColor(returnRequest.status)}`}>
                          {returnRequest.status.replace(/_/g, ' ')}
                        </span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                      {new Date(returnRequest.createdAt).toLocaleDateString()}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-medium">
                      <Link
                        href={`/supplier/returns/${returnRequest.id}`}
                        className="text-indigo-600 hover:text-indigo-900"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {returns.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-sm text-gray-500">
                    No returns found.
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
                  {total} return{total !== 1 ? 's' : ''} total
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Showing {skip + 1}-{Math.min(skip + pageSize, total)} of {total} results
                </p>
              </div>
              <div className="flex gap-2">
                {page > 1 && (
                  <Link
                    href={`/supplier/returns?page=${page - 1}${resolvedSearchParams.q ? `&q=${resolvedSearchParams.q}` : ''}${statusFilter ? `&status=${statusFilter}` : ''}`}
                    className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Previous
                  </Link>
                )}
                {page < totalPages && (
                  <Link
                    href={`/supplier/returns?page=${page + 1}${resolvedSearchParams.q ? `&q=${resolvedSearchParams.q}` : ''}${statusFilter ? `&status=${statusFilter}` : ''}`}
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
