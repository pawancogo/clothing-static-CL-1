'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Pagination } from './Pagination';
import { TableViewControls, TableViewPreferences, TableDensity } from './TableViewControls';

interface Order {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  total: string;
  tax: string;
  shipping: string;
  createdAt: string;
  user: {
    id: string;
    name: string | null;
    email: string;
  };
  organization: {
    id: string;
    name: string;
    slug: string;
  };
  _count: {
    items: number;
  };
}

const DEFAULT_PER_PAGE_OPTIONS = [10, 15, 25, 50, 100];

interface OrdersTableProps {
  initialOrders: Order[];
  total: number;
  currentPage: number;
  pageSize: number;
  perPageOptions?: number[];
}

export function OrdersTable({
  initialOrders,
  total,
  currentPage,
  pageSize,
  perPageOptions = DEFAULT_PER_PAGE_OPTIONS,
}: OrdersTableProps) {
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();

  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [totalCount, setTotalCount] = useState(total);
  const [isLoading, setIsLoading] = useState(false);
  const [currentPageState, setCurrentPageState] = useState(currentPage);
  const [prefs, setPrefs] = useState<TableViewPreferences>({
    visibleColumns: ['order', 'customer', 'supplier', 'status', 'totals', 'created', 'actions'],
    density: 'comfortable',
  });
  
  useEffect(() => {
    let isActive = true;
    const fetchOrders = async () => {
      setIsLoading(true);
      try {
        const url = queryString ? `/api/admin/orders?${queryString}` : `/api/admin/orders`;
        const response = await fetch(url, {
          credentials: 'include',
          cache: 'no-store',
        });
        
        if (response.ok) {
          const data = await response.json();
          if (!isActive) return;
          setOrders(data.orders || []);
          setTotalCount(data.total);
          setCurrentPageState(data.page);
        }
      } catch (error) {
        if (isActive) {
          console.error('Error fetching orders:', error);
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    fetchOrders();
    return () => {
      isActive = false;
    };
  }, [queryString]);

  const skip = (currentPageState - 1) * pageSize;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const isColumnVisible = (column: string) => prefs.visibleColumns.includes(column);

  function StatusPill({ label, tone }: { label: string; tone: "gray" | "indigo" | "amber" }) {
    const palette: Record<typeof tone, string> = {
      gray: "bg-gray-100 text-gray-700",
      indigo: "bg-indigo-50 text-indigo-700",
      amber: "bg-amber-50 text-amber-700",
    };

    return (
      <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${palette[tone]}`}>
        {label.replace("_", " ")}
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
      <div className="flex items-center justify-end px-6 pb-4">
        <TableViewControls
          storageKey="admin-orders"
          columns={[
            { id: 'order', label: 'Order' },
            { id: 'customer', label: 'Customer' },
            { id: 'supplier', label: 'Supplier' },
            { id: 'status', label: 'Status' },
            { id: 'totals', label: 'Totals' },
            { id: 'created', label: 'Created' },
            { id: 'actions', label: 'Actions' },
          ]}
          defaultPreferences={{
            visibleColumns: ['order', 'customer', 'supplier', 'status', 'totals', 'created', 'actions'],
            density: 'comfortable',
          }}
          onChange={setPrefs}
        />
      </div>
      <div className="overflow-x-auto px-6">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-800">
          <thead className="bg-gray-50 dark:bg-slate-900">
            <tr>
              {isColumnVisible('order') && <Th density={prefs.density}>Order</Th>}
              {isColumnVisible('customer') && <Th density={prefs.density}>Customer</Th>}
              {isColumnVisible('supplier') && <Th density={prefs.density}>Supplier</Th>}
              {isColumnVisible('status') && <Th density={prefs.density}>Status</Th>}
              {isColumnVisible('totals') && <Th density={prefs.density}>Totals</Th>}
              {isColumnVisible('created') && <Th density={prefs.density}>Created</Th>}
              {isColumnVisible('actions') && <Th density={prefs.density}>Actions</Th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 bg-white dark:divide-slate-800 dark:bg-slate-900">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-sm text-gray-500 dark:text-slate-400">
                  Loading...
                </td>
              </tr>
            ) : (
              <>
                {orders.map((order) => (
                  <tr key={order.id} className="align-top">
                    {isColumnVisible('order') && (
                      <Td density={prefs.density}>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                        {order.orderNumber}
                      </p>
                        <p className="text-xs text-gray-500 dark:text-slate-400">
                        {order._count.items} item{order._count.items !== 1 ? 's' : ''}
                      </p>
                    </Td>
                    )}
                    {isColumnVisible('customer') && (
                      <Td density={prefs.density}>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                        {order.user.name || order.user.email}
                      </p>
                        <p className="text-xs text-gray-500 dark:text-slate-400">{order.user.email}</p>
                    </Td>
                    )}
                    {isColumnVisible('supplier') && (
                      <Td density={prefs.density}>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                        {order.organization.name}
                      </p>
                        <p className="text-xs text-gray-500 dark:text-slate-400">
                        {order.organization.slug}
                      </p>
                    </Td>
                    )}
                    {isColumnVisible('status') && (
                      <Td density={prefs.density}>
                      <div className="space-y-1">
                        <StatusPill label={order.status} tone="gray" />
                        <StatusPill label={order.paymentStatus} tone="indigo" />
                        <StatusPill label={order.fulfillmentStatus} tone="amber" />
                      </div>
                    </Td>
                    )}
                    {isColumnVisible('totals') && (
                      <Td density={prefs.density}>
                        <p className="text-sm font-semibold text-gray-900 dark:text-white">
                        ₹{parseFloat(order.total).toFixed(2)}
                      </p>
                        <p className="text-xs text-gray-400 dark:text-slate-400">
                        Tax ₹{parseFloat(order.tax).toFixed(2)} / Ship ₹{parseFloat(order.shipping).toFixed(2)}
                      </p>
                    </Td>
                    )}
                    {isColumnVisible('created') && (
                      <Td density={prefs.density}>
                        <p className="text-sm text-gray-600 dark:text-slate-200">
                        {formatDate(order.createdAt)}
                      </p>
                        <p className="text-xs text-gray-400 dark:text-slate-400">
                        {timeAgo(order.createdAt)}
                      </p>
                    </Td>
                    )}
                    {isColumnVisible('actions') && (
                      <Td density={prefs.density}>
                      <Link
                        href={`/admin/orders/${order.id}`}
                          className="text-sm text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
                      >
                        View
                      </Link>
                    </Td>
                    )}
                  </tr>
                ))}
                {orders.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-sm text-gray-500 dark:text-slate-400">
                      No orders found.
                    </td>
                  </tr>
                )}
              </>
            )}
          </tbody>
        </table>
      </div>
      <div className="border-t border-gray-200 px-6 py-4 dark:border-slate-800">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-900 dark:text-white">
              {totalCount} result{totalCount !== 1 ? 's' : ''} total
            </p>
            <p className="text-xs text-gray-500 mt-1 dark:text-slate-400">
              Showing {skip + 1}-{Math.min(skip + pageSize, totalCount)} of {totalCount} results ({pageSize} per page)
            </p>
          </div>
          <Pagination
            currentPage={currentPageState}
            totalPages={totalPages}
            basePath="/admin/orders"
            perPage={pageSize}
            perPageOptions={perPageOptions}
            totalItems={totalCount}
          />
        </div>
      </div>
    </>
  );
}

function Th({ children, density }: { children: React.ReactNode; density: TableDensity }) {
  const padding = density === 'compact' ? 'px-3 py-2' : 'px-4 py-3';
  return (
    <th
      scope="col"
      className={`${padding} text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-300`}
    >
      {children}
    </th>
  );
}

function Td({ children, density }: { children: React.ReactNode; density: TableDensity }) {
  const padding = density === 'compact' ? 'px-3 py-2.5' : 'px-4 py-4';
  return <td className={`${padding} text-sm text-gray-700 dark:text-slate-200`}>{children}</td>;
}

