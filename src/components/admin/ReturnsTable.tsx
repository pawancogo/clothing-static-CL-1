'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Pagination } from './Pagination';

interface Return {
  id: string;
  returnNumber: string;
  status: string;
  refundStatus: string;
  refundAmount: string | null;
  createdAt: string;
  order: {
    id: string;
    orderNumber: string;
    user: {
      id: string;
      name: string | null;
      email: string;
    };
  };
  organization: {
    id: string;
    name: string;
    slug: string;
  } | null;
  _count: {
    items: number;
  };
}

const DEFAULT_PER_PAGE_OPTIONS = [10, 15, 25, 50, 100];

interface ReturnsTableProps {
  initialReturns: Return[];
  total: number;
  currentPage: number;
  pageSize: number;
  perPageOptions?: number[];
}

export function ReturnsTable({
  initialReturns,
  total,
  currentPage,
  pageSize,
  perPageOptions = DEFAULT_PER_PAGE_OPTIONS,
}: ReturnsTableProps) {
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();
  
  const [returns, setReturns] = useState<Return[]>(initialReturns);
  const [totalCount, setTotalCount] = useState(total);
  const [isLoading, setIsLoading] = useState(false);
  const [currentPageState, setCurrentPageState] = useState(currentPage);
  
  useEffect(() => {
    let isActive = true;
    const fetchReturns = async () => {
      setIsLoading(true);
      try {
        const url = queryString ? `/api/admin/returns?${queryString}` : `/api/admin/returns`;
        const response = await fetch(url, {
          credentials: 'include',
          cache: 'no-store',
        });
        
        if (response.ok) {
          const data = await response.json();
          if (!isActive) return;
          setReturns(data.returns || []);
          setTotalCount(data.total);
          setCurrentPageState(data.page);
        }
      } catch (error) {
        if (isActive) {
          console.error('Error fetching returns:', error);
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    fetchReturns();
    return () => {
      isActive = false;
    };
  }, [queryString]);

  const skip = (currentPageState - 1) * pageSize;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  function StatusBadge({ status }: { status: string }) {
    const palette: Record<string, string> = {
      PENDING: "bg-amber-50 text-amber-700",
      APPROVED: "bg-emerald-50 text-emerald-700",
      REJECTED: "bg-rose-50 text-rose-700",
      PICKUP_SCHEDULED: "bg-blue-50 text-blue-700",
      PICKED_UP: "bg-indigo-50 text-indigo-700",
      RECEIVED: "bg-purple-50 text-purple-700",
      PROCESSING: "bg-yellow-50 text-yellow-700",
      REFUNDED: "bg-emerald-100 text-emerald-800",
      CANCELLED: "bg-gray-100 text-gray-700",
    };

    const className = palette[status] ?? "bg-gray-100 text-gray-600";

    return (
      <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${className}`}>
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
              <Th>Return</Th>
              <Th>Customer</Th>
              <Th>Supplier</Th>
              <Th>Items</Th>
              <Th>Status</Th>
              <Th>Created</Th>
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
                {returns.map((returnItem) => (
                  <tr key={returnItem.id} className="align-top">
                    <Td>
                      <p className="text-sm font-medium text-gray-900">
                        {returnItem.returnNumber}
                      </p>
                      <p className="text-xs text-gray-500">
                        Order {returnItem.order.orderNumber}
                      </p>
                    </Td>
                    <Td>
                      <p className="text-sm font-medium text-gray-900">
                        {returnItem.order.user.name || returnItem.order.user.email}
                      </p>
                      <p className="text-xs text-gray-500">
                        {returnItem.order.user.email}
                      </p>
                    </Td>
                    <Td>
                      <p className="text-sm font-medium text-gray-900">
                        {returnItem.organization?.name ?? "Platform"}
                      </p>
                      {returnItem.organization && (
                        <p className="text-xs text-gray-500">
                          {returnItem.organization.slug}
                        </p>
                      )}
                    </Td>
                    <Td>
                      <p className="text-sm font-semibold text-gray-900">
                        {returnItem._count.items} item{returnItem._count.items !== 1 ? 's' : ''}
                      </p>
                      {returnItem.refundAmount && (
                        <p className="text-xs text-gray-400">
                          ₹{parseFloat(returnItem.refundAmount).toFixed(2)}
                        </p>
                      )}
                    </Td>
                    <Td>
                      <StatusBadge status={returnItem.status} />
                    </Td>
                    <Td>
                      <p className="text-sm text-gray-600">
                        {formatDate(returnItem.createdAt)}
                      </p>
                      <p className="text-xs text-gray-400">
                        {timeAgo(returnItem.createdAt)}
                      </p>
                    </Td>
                    <Td>
                      <Link
                        href={`/admin/returns/${returnItem.id}`}
                        className="text-sm text-indigo-600 hover:text-indigo-500"
                      >
                        View
                      </Link>
                    </Td>
                  </tr>
                ))}
                {returns.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-sm text-gray-500">
                      No returns found.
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
            basePath="/admin/returns"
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

