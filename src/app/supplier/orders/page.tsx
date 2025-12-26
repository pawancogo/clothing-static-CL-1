import { prisma } from "@/lib/db/prisma";
import { requireSupplierSession } from "@/lib/auth/supplier-session";
import Link from "next/link";
import { ShoppingCart, Package, Truck, CheckCircle2, Clock, XCircle } from "lucide-react";
import { CommonFilters } from "@/components/admin/CommonFilters";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

type SearchParams = {
  q?: string;
  status?: string;
  fulfillment?: string;
  payment?: string;
  page?: string;
};

export default async function SupplierOrdersPage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams> | SearchParams;
}) {
  const payload = await requireSupplierSession("/supplier/orders");
  const resolvedSearchParams = searchParams instanceof Promise 
    ? await searchParams 
    : (searchParams || {});

  const page = Math.max(parseInt(resolvedSearchParams.page ?? "1", 10) || 1, 1);
  const pageSize = 20;
  const skip = (page - 1) * pageSize;
  const searchQuery = resolvedSearchParams.q?.trim() || "";
  const statusFilter = resolvedSearchParams.status;
  const fulfillmentFilter = resolvedSearchParams.fulfillment;
  const paymentFilter = resolvedSearchParams.payment;

  const where: any = {
    organizationId: payload.organizationId,
  };

  if (searchQuery) {
    where.OR = [
      { orderNumber: { contains: searchQuery, mode: "insensitive" } },
      { user: { name: { contains: searchQuery, mode: "insensitive" } } },
      { user: { email: { contains: searchQuery, mode: "insensitive" } } },
    ];
  }

  if (statusFilter) {
    where.status = statusFilter;
  }

  if (fulfillmentFilter) {
    where.fulfillmentStatus = fulfillmentFilter;
  }

  if (paymentFilter) {
    where.paymentStatus = paymentFilter;
  }

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        items: {
          take: 2,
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
    prisma.order.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const statusOptions = [
    { value: "PENDING", label: "Pending" },
    { value: "CONFIRMED", label: "Confirmed" },
    { value: "PROCESSING", label: "Processing" },
    { value: "SHIPPED", label: "Shipped" },
    { value: "DELIVERED", label: "Delivered" },
    { value: "CANCELLED", label: "Cancelled" },
  ];
  const fulfillmentOptions = [
    { value: "PENDING", label: "Pending" },
    { value: "PROCESSING", label: "Processing" },
    { value: "SHIPPED", label: "Shipped" },
    { value: "DELIVERED", label: "Delivered" },
  ];
  const paymentOptions = [
    { value: "PENDING", label: "Pending" },
    { value: "PAID", label: "Paid" },
    { value: "FAILED", label: "Failed" },
    { value: "REFUNDED", label: "Refunded" },
  ];

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "DELIVERED":
        return CheckCircle2;
      case "SHIPPED":
        return Truck;
      case "PROCESSING":
        return Package;
      case "PENDING":
        return Clock;
      case "CANCELLED":
        return XCircle;
      default:
        return ShoppingCart;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "DELIVERED":
        return "bg-green-100 text-green-800";
      case "SHIPPED":
        return "bg-blue-100 text-blue-800";
      case "PROCESSING":
        return "bg-yellow-100 text-yellow-800";
      case "PENDING":
        return "bg-gray-100 text-gray-800";
      case "CANCELLED":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
            Order Management
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-gray-900">Orders</h1>
          <p className="mt-1 text-sm text-gray-600">
            Manage and fulfill customer orders
          </p>
        </div>
      </div>

      <CommonFilters
        total={total}
        searchValue={resolvedSearchParams.q || ""}
        statusValue={statusFilter || ""}
        searchPlaceholder="Search by order number, customer name, or email..."
        statusOptions={statusOptions}
        statusLabel="Order Status"
        showStatusFilter={true}
        resultsPerPage={pageSize}
      />

      <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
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
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Payment
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Fulfillment
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Total
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Date
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {orders.map((order) => {
                const StatusIcon = getStatusIcon(order.fulfillmentStatus);
                return (
                  <tr key={order.id}>
                    <td className="whitespace-nowrap px-6 py-4">
                      <Link
                        href={`/supplier/orders/${order.id}`}
                        className="text-sm font-semibold text-indigo-600 hover:text-indigo-900"
                      >
                        {order.orderNumber}
                      </Link>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">
                        {order.user.name || "N/A"}
                      </div>
                      <div className="text-xs text-gray-500">{order.user.email}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      <div>
                        {order.items[0]?.product.name}
                        {order._count.items > 1 && (
                          <span className="text-gray-400"> +{order._count.items - 1} more</span>
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm">
                      <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${getStatusColor(order.status)}`}>
                        {order.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm">
                      <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${
                        order.paymentStatus === "PAID"
                          ? "bg-green-100 text-green-800"
                          : order.paymentStatus === "FAILED"
                          ? "bg-red-100 text-red-800"
                          : "bg-yellow-100 text-yellow-800"
                      }`}>
                        {order.paymentStatus}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm">
                      <div className="flex items-center gap-2">
                        <StatusIcon className="h-4 w-4 text-gray-400" />
                        <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${getStatusColor(order.fulfillmentStatus)}`}>
                          {order.fulfillmentStatus}
                        </span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm font-semibold text-gray-900">
                      ₹{Number(order.total).toFixed(2)}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-medium">
                      <Link
                        href={`/supplier/orders/${order.id}`}
                        className="text-indigo-600 hover:text-indigo-900"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {orders.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-sm text-gray-500">
                    No orders found.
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
                  {total} order{total !== 1 ? 's' : ''} total
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Showing {skip + 1}-{Math.min(skip + pageSize, total)} of {total} results
                </p>
              </div>
              <div className="flex gap-2">
                {page > 1 && (
                  <Link
                    href={`/supplier/orders?page=${page - 1}${resolvedSearchParams.q ? `&q=${resolvedSearchParams.q}` : ''}${statusFilter ? `&status=${statusFilter}` : ''}${fulfillmentFilter ? `&fulfillment=${fulfillmentFilter}` : ''}${paymentFilter ? `&payment=${paymentFilter}` : ''}`}
                    className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Previous
                  </Link>
                )}
                {page < totalPages && (
                  <Link
                    href={`/supplier/orders?page=${page + 1}${resolvedSearchParams.q ? `&q=${resolvedSearchParams.q}` : ''}${statusFilter ? `&status=${statusFilter}` : ''}${fulfillmentFilter ? `&fulfillment=${fulfillmentFilter}` : ''}${paymentFilter ? `&payment=${paymentFilter}` : ''}`}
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
