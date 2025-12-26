import { prisma } from "@/lib/db/prisma";
import { Suspense } from "react";
import { CommonFilters } from "@/components/admin/CommonFilters";
import { SupportTicketsTable } from "@/components/admin/SupportTicketsTable";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

type SearchParams = {
  q?: string;
  status?: string;
  priority?: string;
  category?: string;
  org?: string;
  user?: string;
  escalated?: string;
  page?: string;
  perPage?: string;
};

const PER_PAGE_OPTIONS = [10, 15, 25, 50, 100];

export default async function AdminSupportPage({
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
  const priorityFilter = resolvedSearchParams.priority;
  const categoryFilter = resolvedSearchParams.category;
  const orgFilter = resolvedSearchParams.org;
  const userFilter = resolvedSearchParams.user;
  const escalatedFilter = resolvedSearchParams.escalated;

  const where: any = {};

  if (searchQuery) {
    where.OR = [
      { ticketNumber: { contains: searchQuery, mode: "insensitive" } },
      { subject: { contains: searchQuery, mode: "insensitive" } },
      { user: { email: { contains: searchQuery, mode: "insensitive" } } },
      { user: { name: { contains: searchQuery, mode: "insensitive" } } },
    ];
  }

  if (statusFilter) {
    where.status = statusFilter;
  }

  if (priorityFilter) {
    where.priority = priorityFilter;
  }

  if (categoryFilter) {
    where.category = categoryFilter;
  }

  if (orgFilter) {
    where.organizationId = orgFilter;
  }

  if (userFilter) {
    where.userId = userFilter;
  }

  if (escalatedFilter === "true") {
    where.isEscalated = true;
  } else if (escalatedFilter === "false") {
    where.isEscalated = false;
  }

  const total = await prisma.supportTicket.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(requestedPage, totalPages);
  const skip = (currentPage - 1) * pageSize;

  const tickets = await prisma.supportTicket.findMany({
    where,
    include: {
      user: true,
      organization: true,
      _count: {
        select: {
          messages: true,
          attachments: true,
        },
      },
    },
    orderBy: { updatedAt: "desc" },
    take: pageSize,
    skip,
  });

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

  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
          Support
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-gray-900">
          Support Tickets
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Coordinate triage between customer success and supplier ops.
        </p>
      </header>

      <section className="rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="p-6">
          <CommonFilters
            total={total}
            searchPlaceholder="Search by ticket number, subject, or customer"
            statusOptions={statusOptions}
            statusLabel="Status"
            showStatusFilter={true}
            secondaryOptions={priorityOptions}
            secondaryLabel="Priority"
            showSecondaryFilter={true}
            secondaryParamName="priority"
            resultsPerPage={pageSize}
          />
        </div>
        <Suspense
          fallback={
            <div className="px-6 py-10 text-center text-sm text-gray-500">
              Loading tickets...
            </div>
          }
        >
          <SupportTicketsTable
            initialTickets={tickets.map((t) => ({
              id: t.id,
              ticketNumber: t.ticketNumber,
              subject: t.subject,
              status: t.status,
              priority: t.priority,
              category: t.category,
              isEscalated: t.isEscalated,
              createdAt: t.createdAt.toISOString(),
              updatedAt: t.updatedAt.toISOString(),
              resolvedAt: t.resolvedAt?.toISOString() || null,
              user: t.user
                ? {
                    id: t.user.id,
                    name: t.user.name,
                    email: t.user.email,
                  }
                : null,
              organization: t.organization
                ? {
                    id: t.organization.id,
                    name: t.organization.name,
                    slug: t.organization.slug,
                  }
                : null,
              _count: {
                messages: t._count.messages,
                attachments: t._count.attachments,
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
