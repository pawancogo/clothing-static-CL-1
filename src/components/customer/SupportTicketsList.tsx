'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { HelpCircle, MessageSquare } from 'lucide-react';
import { PaginationSimple } from '@/components/ui/pagination-simple';
import { getUnifiedListItemHover } from '@/lib/ui-hover-effects';
import { PAGINATION, LIST_SPACING, LIST_CONTAINER, EMPTY_STATE } from '@/lib/list-constants';

interface Ticket {
  id: string;
  ticketNumber: string;
  subject: string;
  status: string;
  priority: string;
  updatedAt: Date;
  messages: Array<{
    message: string;
  }>;
  _count: {
    messages: number;
  };
}

interface SupportTicketsListProps {
  tickets: Ticket[];
}

export function SupportTicketsList({ tickets: initialTickets }: SupportTicketsListProps) {
  const [currentPage, setCurrentPage] = useState(1);
  
  const usePagination = initialTickets.length >= PAGINATION.USE_PAGINATION_THRESHOLD;
  const totalPages = usePagination ? Math.ceil(initialTickets.length / PAGINATION.ITEMS_PER_PAGE) : 1;
  
  useEffect(() => {
    setCurrentPage(1);
  }, [initialTickets.length]);
  
  const startIndex = (currentPage - 1) * PAGINATION.ITEMS_PER_PAGE;
  const endIndex = startIndex + PAGINATION.ITEMS_PER_PAGE;
  const tickets = usePagination ? initialTickets.slice(startIndex, endIndex) : initialTickets;
  
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'RESOLVED':
      case 'CLOSED':
        return 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300';
      case 'IN_PROGRESS':
        return 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300';
      default:
        return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'URGENT':
        return 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300';
      case 'HIGH':
        return 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-300';
      case 'MEDIUM':
        return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300';
      default:
        return 'bg-gray-100 dark:bg-gray-900/30 text-gray-800 dark:text-gray-300';
    }
  };

  if (initialTickets.length === 0) {
    return (
      <div className={EMPTY_STATE.CONTAINER}>
        <HelpCircle className={EMPTY_STATE.ICON} />
        <h3 className={EMPTY_STATE.TITLE}>No support tickets</h3>
        <p className={EMPTY_STATE.DESCRIPTION}>
          Create a ticket if you need help with your orders or account
        </p>
        <Link
          href="/customer/support/new"
          className={EMPTY_STATE.BUTTON}
        >
          Create Ticket
        </Link>
      </div>
    );
  }

  return (
    <div className={LIST_SPACING.SECTION_GAP}>
      <div className={`${LIST_CONTAINER.BASE} ${LIST_CONTAINER.DIVIDER}`}>
        {tickets.map((ticket) => (
          <Link
            key={ticket.id}
            href={`/customer/support/${ticket.id}`}
            className={getUnifiedListItemHover().container}
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2 flex-wrap">
                  <p className={`text-lg font-semibold ${getUnifiedListItemHover().textHover}`}>
                    {ticket.subject}
                  </p>
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${getUnifiedListItemHover().badgeScale} ${getStatusColor(
                      ticket.status
                    )}`}
                  >
                    {ticket.status}
                  </span>
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${getUnifiedListItemHover().badgeScale} ${getPriorityColor(
                      ticket.priority
                    )}`}
                  >
                    {ticket.priority}
                  </span>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Ticket #{ticket.ticketNumber}
                </p>
                {ticket.messages[0] && (
                  <p className="text-sm text-gray-500 dark:text-gray-500 mt-2 line-clamp-2">
                    {ticket.messages[0].message}
                  </p>
                )}
                <div className="flex items-center gap-4 mt-3 text-xs text-gray-500 dark:text-gray-500">
                  <span className="flex items-center gap-1">
                    <MessageSquare className="h-3 w-3" />
                    {ticket._count.messages} message{ticket._count.messages !== 1 ? 's' : ''}
                  </span>
                  <span>
                    Updated {new Date(ticket.updatedAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
      
      {/* Pagination */}
      {usePagination && totalPages > 1 && (
          <PaginationSimple
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={initialTickets.length}
            itemsPerPage={PAGINATION.ITEMS_PER_PAGE}
            onPageChange={(page) => {
              setCurrentPage(page);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
      )}
    </div>
  );
}

