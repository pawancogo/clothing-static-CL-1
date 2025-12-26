'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { RotateCcw, Package } from 'lucide-react';
import { PaginationSimple } from '@/components/ui/pagination-simple';
import { getUnifiedListItemHover } from '@/lib/ui-hover-effects';
import { PAGINATION, LIST_SPACING, LIST_CONTAINER, EMPTY_STATE } from '@/lib/list-constants';

interface Return {
  id: string;
  returnNumber: string;
  status: string;
  refundStatus: string;
  refundAmount: any;
  createdAt: Date;
  order: {
    orderNumber: string;
  };
  items: Array<{
    product: {
      name: string;
      images: Array<{ url: string }>;
    };
  }>;
}

interface ReturnsListProps {
  returns: Return[];
}

export function ReturnsList({ returns: initialReturns }: ReturnsListProps) {
  const [currentPage, setCurrentPage] = useState(1);
  
  const usePagination = initialReturns.length >= PAGINATION.USE_PAGINATION_THRESHOLD;
  const totalPages = usePagination ? Math.ceil(initialReturns.length / PAGINATION.ITEMS_PER_PAGE) : 1;
  
  useEffect(() => {
    setCurrentPage(1);
  }, [initialReturns.length]);
  
  const startIndex = (currentPage - 1) * PAGINATION.ITEMS_PER_PAGE;
  const endIndex = startIndex + PAGINATION.ITEMS_PER_PAGE;
  const returns = usePagination ? initialReturns.slice(startIndex, endIndex) : initialReturns;
  
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300';
      case 'APPROVED':
        return 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300';
      case 'REJECTED':
        return 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300';
      default:
        return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300';
    }
  };

  if (initialReturns.length === 0) {
    return (
      <div className={EMPTY_STATE.CONTAINER}>
        <RotateCcw className={EMPTY_STATE.ICON} />
        <h3 className={EMPTY_STATE.TITLE}>No returns yet</h3>
        <p className={EMPTY_STATE.DESCRIPTION}>
          Returns you initiate will appear here
        </p>
        <Link
          href="/customer/orders"
          className={EMPTY_STATE.BUTTON}
        >
          View Orders
        </Link>
      </div>
    );
  }

  return (
    <div className={LIST_SPACING.SECTION_GAP}>
      <div className={`${LIST_CONTAINER.BASE} ${LIST_CONTAINER.DIVIDER}`}>
        {returns.map((returnItem) => (
          <Link
            key={returnItem.id}
            href={`/customer/returns/${returnItem.id}`}
            className={getUnifiedListItemHover().container}
          >
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-center gap-4 flex-1">
                {returnItem.items[0]?.product.images[0] && (
                  <div className={`flex-shrink-0 ${getUnifiedListItemHover().imageContainer}`}>
                    <img
                      src={returnItem.items[0].product.images[0].url}
                      alt={returnItem.items[0].product.name}
                      className={`h-20 w-20 rounded-lg ${getUnifiedListItemHover().image}`}
                    />
                  </div>
                )}
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <p className={`text-lg font-semibold ${getUnifiedListItemHover().textHover}`}>
                      Return #{returnItem.returnNumber}
                    </p>
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${getUnifiedListItemHover().badgeScale} ${getStatusColor(
                        returnItem.status
                      )}`}
                    >
                      {returnItem.status}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    Order #{returnItem.order.orderNumber}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                    Created on{' '}
                    {new Date(returnItem.createdAt).toLocaleDateString('en-US', {
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </p>
                </div>
              </div>
              <div className="text-right">
                {returnItem.refundAmount && (
                  <p className={`text-lg font-bold ${getUnifiedListItemHover().textHover}`}>
                    ₹{parseFloat(returnItem.refundAmount.toString()).toLocaleString('en-IN')}
                  </p>
                )}
                <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                  Refund: {returnItem.refundStatus}
                </p>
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
            totalItems={initialReturns.length}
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

