'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Pagination } from './Pagination';

interface SupportTicket {
  id: string;
  ticketNumber: string;
  subject: string;
  status: string;
  priority: string;
  category: string | null;
  isEscalated: boolean;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  user: {
    id: string;
    name: string | null;
    email: string;
  } | null;
  organization: {
    id: string;
    name: string;
    slug: string;
  } | null;
  _count: {
    messages: number;
    attachments: number;
  };
}

const DEFAULT_PER_PAGE_OPTIONS = [10, 15, 25, 50, 100];

interface SupportTicketsTableProps {
  initialTickets: SupportTicket[];
  total: number;
  currentPage: number;
  pageSize: number;
  perPageOptions?: number[];
}

export function SupportTicketsTable({
  initialTickets,
  total,
  currentPage,
  pageSize,
  perPageOptions = DEFAULT_PER_PAGE_OPTIONS,
}: SupportTicketsTableProps) {
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();

  const [tickets, setTickets] = useState<SupportTicket[]>(initialTickets);
  const [totalCount, setTotalCount] = useState(total);
  const [isLoading, setIsLoading] = useState(false);
  const [currentPageState, setCurrentPageState] = useState(currentPage);
  
  useEffect(() => {
    let isActive = true;
    const fetchTickets = async () => {
      setIsLoading(true);
      try {
        const url = queryString ? `/api/admin/support?${queryString}` : `/api/admin/support`;
        const response = await fetch(url, {
          credentials: 'include',
          cache: 'no-store',
        });
        
        if (response.ok) {
          const data = await response.json();
          if (!isActive) return;
          setTickets(data.tickets || []);
          setTotalCount(data.total);
          setCurrentPageState(data.page);
        }
      } catch (error) {
        if (isActive) {
          console.error('Error fetching tickets:', error);
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    fetchTickets();
    return () => {
      isActive = false;
    };
  }, [queryString]);

  const skip = (currentPageState - 1) * pageSize;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  function PriorityBadge({ priority }: { priority: string }) {
    const palette: Record<string, string> = {
      LOW: "bg-emerald-50 text-emerald-700",
      MEDIUM: "bg-amber-50 text-amber-700",
      HIGH: "bg-rose-50 text-rose-700",
      URGENT: "bg-red-50 text-red-700",
    };
    const className = palette[priority] ?? "bg-gray-100 text-gray-600";
    return (
      <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${className}`}>
        {priority}
      </span>
    );
  }

  function StatusBadge({ status }: { status: string }) {
    const palette: Record<string, string> = {
      OPEN: "bg-indigo-50 text-indigo-700",
      IN_PROGRESS: "bg-amber-50 text-amber-700",
      WAITING_CUSTOMER: "bg-yellow-50 text-yellow-700",
      RESOLVED: "bg-emerald-50 text-emerald-700",
      CLOSED: "bg-gray-100 text-gray-700",
    };
    const className = palette[status] ?? "bg-gray-100 text-gray-600";
    return (
      <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${className}`}>
        {status.replace("_", " ")}
      </span>
    );
  }

  function formatDate(dateString: string) {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(date);
  }

  function timeAgo(dateString: string) {
    const date = new Date(dateString);
    const formatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
    const delta = Date.now() - date.getTime();
    const hours = Math.round(delta / (1000 * 60 * 60));
    const days = Math.round(delta / (1000 * 60 * 60 * 24));

    if (Math.abs(hours) < 24) {
      return formatter.format(-hours, 'hour');
    }

    return formatter.format(-days, 'day');
  }

  return (
    <>
      <div className="overflow-x-auto px-6">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <Th>Ticket</Th>
              <Th>Customer</Th>
              <Th>Organization</Th>
              <Th>Priority</Th>
              <Th>Status</Th>
              <Th>Updated</Th>
              <Th>Actions</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 bg-white">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-sm text-gray-500">
                  Loading...
                </td>
              </tr>
            ) : (
              <>
                {tickets.map((ticket) => (
                  <tr key={ticket.id} className="align-top">
                    <Td>
                      <p className="text-sm font-medium text-gray-900">
                        {ticket.subject}
                      </p>
                      <p className="text-xs text-gray-500">
                        #{ticket.ticketNumber} · {ticket._count.messages} replies
                      </p>
                      {ticket.isEscalated && (
                        <p className="text-xs text-rose-600 font-medium mt-1">
                          ⚠ Escalated
                        </p>
                      )}
                    </Td>
                    <Td>
                      <p className="text-sm font-medium text-gray-900">
                        {ticket.user?.name || ticket.user?.email || "Anonymous"}
                      </p>
                      {ticket.user?.email && (
                        <p className="text-xs text-gray-500">{ticket.user.email}</p>
                      )}
                    </Td>
                    <Td>
                      {ticket.organization ? (
                        <>
                          <p className="text-sm font-medium text-gray-900">
                            {ticket.organization.name}
                          </p>
                          <p className="text-xs text-gray-500">
                            {ticket.organization.slug}
                          </p>
                        </>
                      ) : (
                        <p className="text-xs text-gray-400">General</p>
                      )}
                    </Td>
                    <Td>
                      <PriorityBadge priority={ticket.priority} />
                    </Td>
                    <Td>
                      <StatusBadge status={ticket.status} />
                    </Td>
                    <Td>
                      <p className="text-sm text-gray-600">
                        {formatDate(ticket.updatedAt)}
                      </p>
                      <p className="text-xs text-gray-400">
                        {timeAgo(ticket.updatedAt)}
                      </p>
                    </Td>
                    <Td>
                      <Link
                        href={`/admin/support/${ticket.id}`}
                        className="text-sm text-indigo-600 hover:text-indigo-500"
                      >
                        View
                      </Link>
                    </Td>
                  </tr>
                ))}
                {tickets.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-sm text-gray-500">
                      No tickets found.
                    </td>
                  </tr>
                )}
              </>
            )}
          </tbody>
        </table>
      </div>
      <div className="border-t border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-900">
              {totalCount} result{totalCount !== 1 ? 's' : ''} total
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Showing {skip + 1}-{Math.min(skip + pageSize, totalCount)} of {totalCount} results ({pageSize} per page)
            </p>
          </div>
          <Pagination
            currentPage={currentPageState}
            totalPages={totalPages}
            basePath="/admin/support"
            perPage={pageSize}
            perPageOptions={perPageOptions}
            totalItems={totalCount}
          />
        </div>
      </div>
    </>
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

