'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Pagination } from './Pagination';

const DEFAULT_PER_PAGE_OPTIONS = [10, 15, 25, 50, 100];

interface FinanceTableProps {
  type: 'payouts' | 'transactions';
  initialData: any[];
  total: number;
  currentPage: number;
  pageSize: number;
  perPageOptions?: number[];
  basePath?: string;
}

export function FinanceTable({
  type,
  initialData,
  total,
  currentPage,
  pageSize,
  perPageOptions = DEFAULT_PER_PAGE_OPTIONS,
  basePath = '/admin/finance',
}: FinanceTableProps) {
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();

  const [data, setData] = useState(initialData);
  const [totalCount, setTotalCount] = useState(total);
  const [isLoading, setIsLoading] = useState(false);
  const [currentPageState, setCurrentPageState] = useState(currentPage);
  
  useEffect(() => {
    let isActive = true;
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const params = new URLSearchParams(queryString);
        params.set('type', type);
        const url = `/api/admin/finance?${params.toString()}`;
        const response = await fetch(url, {
          credentials: 'include',
          cache: 'no-store',
        });
        
        if (response.ok) {
          const result = await response.json();
          if (!isActive) return;
          if (type === 'payouts') {
            setData(result.payouts || []);
          } else {
            setData(result.transactions || []);
          }
          setTotalCount(result.total);
          setCurrentPageState(result.page);
        }
      } catch (error) {
        if (isActive) {
          console.error('Error fetching finance data:', error);
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    fetchData();
    return () => {
      isActive = false;
    };
  }, [queryString, type]);

  const skip = (currentPageState - 1) * pageSize;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  function StatusBadge({ status }: { status: string }) {
    const palette: Record<string, string> = {
      PENDING: "bg-amber-50 text-amber-700",
      PROCESSING: "bg-blue-50 text-blue-700",
      COMPLETED: "bg-emerald-50 text-emerald-700",
      FAILED: "bg-rose-50 text-rose-700",
      CANCELLED: "bg-gray-100 text-gray-700",
    };
    const className = palette[status] ?? "bg-gray-100 text-gray-600";
    return (
      <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${className}`}>
        {status}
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

  if (type === 'payouts') {
    return (
      <>
        <div className="overflow-x-auto px-6">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <Th>Organization</Th>
                <Th>Amount</Th>
                <Th>Commission</Th>
                <Th>Orders</Th>
                <Th>Status</Th>
                <Th>Period</Th>
                <Th>Created</Th>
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
                  {data.map((payout: any) => (
                    <tr key={payout.id} className="align-top">
                      <Td>
                        <p className="text-sm font-medium text-gray-900">
                          {payout.organization?.name ?? "Unknown"}
                        </p>
                        <p className="text-xs text-gray-500">
                          {payout.organization?.slug ?? ""}
                        </p>
                      </Td>
                      <Td>
                        <p className="text-sm font-semibold text-gray-900">
                          ₹{parseFloat(payout.amount).toFixed(2)}
                        </p>
                      </Td>
                      <Td>
                        <p className="text-sm text-gray-700">
                          ₹{parseFloat(payout.commission).toFixed(2)}
                        </p>
                      </Td>
                      <Td>
                        <p className="text-sm text-gray-700">
                          {payout.orderCount}
                        </p>
                      </Td>
                      <Td>
                        <StatusBadge status={payout.status} />
                      </Td>
                      <Td>
                        <p className="text-xs text-gray-600">
                          {formatDate(payout.periodStart)} - {formatDate(payout.periodEnd)}
                        </p>
                      </Td>
                      <Td>
                        <p className="text-sm text-gray-600">
                          {formatDate(payout.createdAt)}
                        </p>
                      </Td>
                    </tr>
                  ))}
                  {data.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-sm text-gray-500">
                        No payouts found.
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
            basePath={basePath}
            perPage={pageSize}
            perPageOptions={perPageOptions}
            totalItems={totalCount}
          />
          </div>
        </div>
      </>
    );
  } else {
    return (
      <>
        <div className="overflow-x-auto px-6">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <Th>Type</Th>
                <Th>Amount</Th>
                <Th>Status</Th>
                <Th>Reference</Th>
                <Th>Description</Th>
                <Th>Created</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-gray-500">
                    Loading...
                  </td>
                </tr>
              ) : (
                <>
                  {data.map((transaction: any) => (
                    <tr key={transaction.id} className="align-top">
                      <Td>
                        <p className="text-sm font-medium text-gray-900">
                          {transaction.type.replace("_", " ")}
                        </p>
                      </Td>
                      <Td>
                        <p className="text-sm font-semibold text-gray-900">
                          ₹{parseFloat(transaction.amount).toFixed(2)}
                        </p>
                      </Td>
                      <Td>
                        <StatusBadge status={transaction.status} />
                      </Td>
                      <Td>
                        <p className="text-xs text-gray-600">
                          {transaction.referenceId || transaction.id.slice(0, 8)}
                        </p>
                      </Td>
                      <Td>
                        <p className="text-sm text-gray-700">
                          {transaction.description || '-'}
                        </p>
                      </Td>
                      <Td>
                        <p className="text-sm text-gray-600">
                          {formatDate(transaction.createdAt)}
                        </p>
                      </Td>
                    </tr>
                  ))}
                  {data.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-sm text-gray-500">
                        No transactions found.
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
            basePath={basePath}
            perPage={pageSize}
            perPageOptions={perPageOptions}
            totalItems={totalCount}
          />
          </div>
        </div>
      </>
    );
  }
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

