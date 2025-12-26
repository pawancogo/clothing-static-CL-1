import { prisma } from "@/lib/db/prisma";
import { requireSupplierSession } from "@/lib/auth/supplier-session";
import Link from "next/link";
import { HelpCircle, MessageSquare, AlertCircle, CheckCircle2, Clock } from "lucide-react";
import { CommonFilters } from "@/components/admin/CommonFilters";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

type SearchParams = {
  q?: string;
  status?: string;
  priority?: string;
  page?: string;
};

export default async function SupplierSupportPage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams> | SearchParams;
}) {
  const payload = await requireSupplierSession("/supplier/support");
  const resolvedSearchParams = searchParams instanceof Promise 
    ? await searchParams 
    : (searchParams || {});

  const page = Math.max(parseInt(resolvedSearchParams.page ?? "1", 10) || 1, 1);
  const pageSize = 20;
  const skip = (page - 1) * pageSize;
  const searchQuery = resolvedSearchParams.q?.trim() || "";
  const statusFilter = resolvedSearchParams.status;
  const priorityFilter = resolvedSearchParams.priority;

  const where: any = {
    organizationId: payload.organizationId,
  };

  if (searchQuery) {
    where.OR = [
      { ticketNumber: { contains: searchQuery, mode: "insensitive" } },
      { subject: { contains: searchQuery, mode: "insensitive" } },
      { user: { name: { contains: searchQuery, mode: "insensitive" } } },
      { user: { email: { contains: searchQuery, mode: "insensitive" } } },
    ];
  }

  if (statusFilter) {
    where.status = statusFilter;
  }

  if (priorityFilter) {
    where.priority = priorityFilter;
  }

  const [tickets, total] = await Promise.all([
    prisma.supportTicket.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        _count: {
          select: {
            messages: true,
          },
        },
      },
      orderBy: { updatedAt: "desc" },
      take: pageSize,
      skip,
    }),
    prisma.supportTicket.count({ where }),
  ]);

  const orderIds = Array.from(
    new Set(
      tickets
        .map((ticket) => ticket.orderId)
        .filter((id): id is string => Boolean(id))
    )
  );

  const orders = orderIds.length
    ? await prisma.order.findMany({
        where: { id: { in: orderIds } },
        select: { id: true, orderNumber: true },
      })
    : [];

  const orderMap = new Map(orders.map((order) => [order.id, order]));
  const ticketsWithOrder = tickets.map((ticket) => ({
    ...ticket,
    order: ticket.orderId ? orderMap.get(ticket.orderId) ?? null : null,
  }));

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const statusOptions = [
    { value: "OPEN", label: "Open" },
    { value: "IN_PROGRESS", label: "In Progress" },
    { value: "WAITING_CUSTOMER", label: "Waiting Customer" },
    { value: "RESOLVED", label: "Resolved" },
    { value: "CLOSED", label: "Closed" },
  ];
  const priorityOptions = [
    { value: "LOW", label: "Low" },
    { value: "MEDIUM", label: "Medium" },
    { value: "HIGH", label: "High" },
    { value: "URGENT", label: "Urgent" },
  ];

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "URGENT":
        return "bg-red-100 text-red-800";
      case "HIGH":
        return "bg-orange-100 text-orange-800";
      case "MEDIUM":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "RESOLVED":
      case "CLOSED":
        return "bg-green-100 text-green-800";
      case "IN_PROGRESS":
        return "bg-blue-100 text-blue-800";
      case "WAITING_CUSTOMER":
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
            Customer Support
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-gray-900">Support Tickets</h1>
          <p className="mt-1 text-sm text-gray-600">
            Manage customer support tickets and inquiries
          </p>
        </div>
        <Link
          href="/supplier/support/new"
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          <HelpCircle className="h-4 w-4" />
          New Ticket
        </Link>
      </div>

      <CommonFilters
        total={total}
        searchValue={resolvedSearchParams.q || ""}
        statusValue={statusFilter || ""}
        searchPlaceholder="Search by ticket number, subject, or customer..."
        statusOptions={statusOptions}
        statusLabel="Status"
        showStatusFilter={true}
        secondaryOptions={priorityOptions}
        secondaryLabel="Priority"
        showSecondaryFilter={true}
        secondaryValue={priorityFilter || ""}
        resultsPerPage={pageSize}
      />

      <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Ticket
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Subject
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Customer
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Order
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Priority
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Messages
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Updated
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {ticketsWithOrder.map((ticket) => (
                <tr key={ticket.id}>
                  <td className="whitespace-nowrap px-6 py-4">
                    <Link
                      href={`/supplier/support/${ticket.id}`}
                      className="text-sm font-semibold text-indigo-600 hover:text-indigo-900"
                    >
                      {ticket.ticketNumber}
                    </Link>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-sm font-medium text-gray-900">{ticket.subject}</p>
                    {ticket.category && (
                      <p className="text-xs text-gray-500">{ticket.category}</p>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm font-medium text-gray-900">
                      {ticket.user?.name || "N/A"}
                    </div>
                    <div className="text-xs text-gray-500">{ticket.user?.email}</div>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                    {ticket.order ? (
                      <Link
                        href={`/supplier/orders/${ticket.order.id}`}
                        className="text-indigo-600 hover:text-indigo-900"
                      >
                        {ticket.order.orderNumber}
                      </Link>
                    ) : (
                      "-"
                    )}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm">
                    <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${getPriorityColor(ticket.priority)}`}>
                      {ticket.priority}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm">
                    <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${getStatusColor(ticket.status)}`}>
                      {ticket.status.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                    <div className="flex items-center gap-1">
                      <MessageSquare className="h-4 w-4" />
                      {ticket._count.messages}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                    {new Date(ticket.updatedAt).toLocaleDateString()}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-medium">
                    <Link
                      href={`/supplier/support/${ticket.id}`}
                      className="text-indigo-600 hover:text-indigo-900"
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))}
              {tickets.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-sm text-gray-500">
                    No support tickets found.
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
                  {total} ticket{total !== 1 ? 's' : ''} total
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Showing {skip + 1}-{Math.min(skip + pageSize, total)} of {total} results
                </p>
              </div>
              <div className="flex gap-2">
                {page > 1 && (
                  <Link
                    href={`/supplier/support?page=${page - 1}${resolvedSearchParams.q ? `&q=${resolvedSearchParams.q}` : ''}${statusFilter ? `&status=${statusFilter}` : ''}${priorityFilter ? `&priority=${priorityFilter}` : ''}`}
                    className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Previous
                  </Link>
                )}
                {page < totalPages && (
                  <Link
                    href={`/supplier/support?page=${page + 1}${resolvedSearchParams.q ? `&q=${resolvedSearchParams.q}` : ''}${statusFilter ? `&status=${statusFilter}` : ''}${priorityFilter ? `&priority=${priorityFilter}` : ''}`}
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
