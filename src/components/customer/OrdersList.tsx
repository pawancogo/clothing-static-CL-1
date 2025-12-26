'use client';

import Link from 'next/link';
import { Package, Search, ChevronDown, ChevronUp, Package2, Truck, CheckCircle2, Clock, AlertCircle, Store, ArrowRight } from 'lucide-react';
import { useState, useMemo, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CustomSelect } from '@/components/custom-select';
import { PaginationSimple } from '@/components/ui/pagination-simple';
import { getUnifiedListItemHover } from '@/lib/ui-hover-effects';
import { LIST_SPACING, LIST_CONTAINER, EMPTY_STATE } from '@/lib/list-constants';

interface Order {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  total: number;
  createdAt: string;
  items: Array<{
    product: {
      name: string;
      images: Array<{ url: string }>;
    };
    variant: {
      name: string;
    };
    quantity: number;
  }>;
  organization: {
    id: string;
    name: string;
  };
  orderGroup: {
    id: string;
    groupNumber: string;
    totalAmount: number;
  } | null;
}

interface Organization {
  id: string;
  name: string;
}

interface OrdersListProps {
  orders: Order[];
  total: number;
  currentPage: number;
  pageSize: number;
  statusFilter?: string;
  organizationFilter?: string;
  organizations: Organization[];
}

export function OrdersList({
  orders,
  total,
  currentPage,
  pageSize,
  statusFilter,
  organizationFilter,
  organizations,
}: OrdersListProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

  const statusOptions = [
    { value: 'ALL', label: 'All Orders' },
    { value: 'PENDING', label: 'Pending' },
    { value: 'CONFIRMED', label: 'Confirmed' },
    { value: 'PROCESSING', label: 'Processing' },
    { value: 'SHIPPED', label: 'Shipped' },
    { value: 'DELIVERED', label: 'Delivered' },
    { value: 'CANCELLED', label: 'Cancelled' },
  ];

  // Group orders by orderGroup
  const groupedOrders = useMemo(() => {
    const groups = new Map<string, Order[]>();
    const ungrouped: Order[] = [];

    orders.forEach((order) => {
      if (order.orderGroup) {
        const groupId = order.orderGroup.id;
        if (!groups.has(groupId)) {
          groups.set(groupId, []);
        }
        groups.get(groupId)!.push(order);
      } else {
        ungrouped.push(order);
      }
    });

    return { groups, ungrouped };
  }, [orders]);

  const handleStatusChange = (status: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (status === 'ALL') {
      params.delete('status');
    } else {
      params.set('status', status);
    }
    params.set('page', '1');
    router.push(`/customer/orders?${params.toString()}`);
  };

  const handleOrgChange = (orgId: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (orgId === 'ALL') {
      params.delete('org');
    } else {
      params.set('org', orgId);
    }
    params.set('page', '1');
    router.push(`/customer/orders?${params.toString()}`);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams(searchParams.toString());
    if (searchQuery) {
      params.set('q', searchQuery);
    } else {
      params.delete('q');
    }
    params.set('page', '1');
    router.push(`/customer/orders?${params.toString()}`);
  };

  const toggleGroup = (groupId: string) => {
    const newExpanded = new Set(expandedGroups);
    if (newExpanded.has(groupId)) {
      newExpanded.delete(groupId);
    } else {
      newExpanded.add(groupId);
    }
    setExpandedGroups(newExpanded);
  };

  const totalPages = Math.ceil(total / pageSize);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'DELIVERED':
        return 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300';
      case 'SHIPPED':
        return 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300';
      case 'CANCELLED':
        return 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300';
      case 'CONFIRMED':
      case 'PROCESSING':
        return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300';
      default:
        return 'bg-gray-100 dark:bg-gray-900/30 text-gray-800 dark:text-gray-300';
    }
  };

  const getGroupStatus = (groupOrders: Order[]) => {
    const statuses = new Set(groupOrders.map(o => o.status));
    if (statuses.has('DELIVERED') && statuses.size === 1) return 'DELIVERED';
    if (statuses.has('SHIPPED')) return 'SHIPPED';
    if (statuses.has('PROCESSING')) return 'PROCESSING';
    if (statuses.has('CONFIRMED')) return 'CONFIRMED';
    return 'PENDING';
  };

  const getPaymentStatusIcon = (paymentStatus: string) => {
    switch (paymentStatus) {
      case 'PAID':
        return <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />;
      case 'FAILED':
        return <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400" />;
      default:
        return <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'DELIVERED':
        return <CheckCircle2 className="h-4 w-4" />;
      case 'SHIPPED':
        return <Truck className="h-4 w-4" />;
      case 'PROCESSING':
      case 'CONFIRMED':
        return <Package2 className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const getGroupProgress = (groupOrders: Order[]) => {
    const total = groupOrders.length;
    const delivered = groupOrders.filter(o => o.status === 'DELIVERED').length;
    const shipped = groupOrders.filter(o => o.status === 'SHIPPED').length;
    return {
      total,
      delivered,
      shipped,
      progress: total > 0 ? ((delivered + shipped) / total) * 100 : 0
    };
  };

  // Auto-expand groups if there's only one group or if URL has group parameter
  useEffect(() => {
    const groupParam = searchParams.get('group');
    if (groupParam && groupedOrders.groups.size > 0) {
      const groupId = Array.from(groupedOrders.groups.keys())[0];
      if (groupId && !expandedGroups.has(groupId)) {
        setExpandedGroups(new Set([groupId]));
      }
    } else if (groupedOrders.groups.size === 1 && expandedGroups.size === 0) {
      const groupId = Array.from(groupedOrders.groups.keys())[0];
      if (groupId) {
        setExpandedGroups(new Set([groupId]));
      }
    }
  }, [searchParams, groupedOrders.groups.size, expandedGroups.size]);

  return (
    <div className={LIST_SPACING.SECTION_GAP}>
      {/* Filters */}
      <div className={`${LIST_CONTAINER.BASE} p-4`}>
        <div className="flex flex-col md:flex-row gap-4">
          <form onSubmit={handleSearch} className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by order number..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>
          </form>
          <CustomSelect
            options={statusOptions}
            value={statusFilter || 'ALL'}
            onChange={handleStatusChange}
            placeholder="All Orders"
            className="min-w-[150px]"
          />
          {organizations.length > 0 && (
            <CustomSelect
              options={[
                { value: 'ALL', label: 'All Suppliers' },
                ...organizations.map(org => ({ value: org.id, label: org.name })),
              ]}
              value={organizationFilter || 'ALL'}
              onChange={handleOrgChange}
              placeholder="All Suppliers"
              className="min-w-[150px]"
            />
          )}
        </div>
      </div>

      {/* Orders List */}
      {orders.length === 0 ? (
        <div className={EMPTY_STATE.CONTAINER}>
          <Package className={EMPTY_STATE.ICON} />
          <h3 className={EMPTY_STATE.TITLE}>No orders found</h3>
          <p className={EMPTY_STATE.DESCRIPTION}>
            {statusFilter && statusFilter !== 'ALL'
              ? `You don't have any ${statusFilter.toLowerCase()} orders`
              : "You haven't placed any orders yet"}
          </p>
          <Link
            href="/products"
            className={EMPTY_STATE.BUTTON}
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Grouped Orders */}
          {Array.from(groupedOrders.groups.entries()).map(([groupId, groupOrders]) => {
            const firstOrder = groupOrders[0];
            const groupInfo = firstOrder.orderGroup!;
            const isExpanded = expandedGroups.has(groupId);
            const groupStatus = getGroupStatus(groupOrders);
            const groupTotal = groupOrders.reduce((sum, o) => sum + o.total, 0);
            const progress = getGroupProgress(groupOrders);
            const allPaid = groupOrders.every(o => o.paymentStatus === 'PAID');
            const hasFailed = groupOrders.some(o => o.paymentStatus === 'FAILED');

            return (
              <div
                key={groupId}
                className="bg-white dark:bg-white/5 rounded-lg border border-gray-200 dark:border-white/10 overflow-hidden"
              >
                {/* Group Header */}
                <div
                  className="p-4 sm:p-6 cursor-pointer hover:bg-gray-50 dark:hover:bg-white/10 transition-colors"
                  onClick={() => toggleGroup(groupId)}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <Package2 className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4 text-gray-400" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-gray-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">
                            Order Group #{groupInfo.groupNumber}
                          </h3>
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${getStatusColor(groupStatus)}`}>
                            {getStatusIcon(groupStatus)}
                            {groupStatus}
                          </span>
                        </div>
                        {groupOrders.length > 1 && (
                          <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400 mb-1">
                            <span>Progress:</span>
                            <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-1.5 max-w-[100px]">
                              <div 
                                className="bg-purple-600 dark:bg-purple-400 h-full"
                                style={{ width: `${progress.progress}%` }}
                              />
                            </div>
                            <span>{progress.delivered + progress.shipped}/{progress.total}</span>
                          </div>
                        )}
                        <div className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
                          {groupOrders.length} order{groupOrders.length !== 1 ? 's' : ''} from {groupOrders.length} supplier{groupOrders.length !== 1 ? 's' : ''} • {new Date(firstOrder.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </div>
                      </div>
                    </div>
                    <div className="flex-shrink-0 text-right">
                      <p className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white">
                        ₹{groupTotal.toLocaleString('en-IN')}
                      </p>
                      <div className="flex items-center justify-end gap-1.5 mt-1">
                        {getPaymentStatusIcon(allPaid ? 'PAID' : hasFailed ? 'FAILED' : 'PENDING')}
                        <span className={`text-xs font-medium ${allPaid ? 'text-green-600 dark:text-green-400' : hasFailed ? 'text-red-600 dark:text-red-400' : 'text-amber-600 dark:text-amber-400'}`}>
                          {allPaid ? 'All Paid' : hasFailed ? 'Payment Failed' : 'Payment Pending'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Expanded Orders */}
                {isExpanded && (
                  <div className="border-t border-gray-200 dark:border-white/10 bg-gray-50/50 dark:bg-white/5">
                    <div className="px-4 sm:px-6 py-2 bg-purple-50/50 dark:bg-purple-500/10">
                      <p className="text-xs font-semibold text-purple-700 dark:text-purple-300 uppercase">
                        Individual Orders ({groupOrders.length})
                      </p>
                    </div>
                    <div className="divide-y divide-gray-200 dark:divide-white/10">
                      {groupOrders.map((order) => (
                        <Link
                          key={order.id}
                          href={`/customer/orders/${order.id}`}
                          className="block p-4 sm:p-5 hover:bg-white dark:hover:bg-white/10 transition-colors"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center justify-between gap-4">
                            <div className="flex items-center gap-4 flex-1 min-w-0">
                              {order.items[0]?.product.images[0] ? (
                                <img
                                  src={order.items[0].product.images[0].url}
                                  alt={order.items[0].product.name}
                                  className="h-16 w-16 sm:h-20 sm:w-20 rounded-lg object-cover border border-gray-200 dark:border-white/10 flex-shrink-0"
                                />
                              ) : (
                                <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-lg bg-gray-200 dark:bg-gray-700 flex items-center justify-center flex-shrink-0">
                                  <Package className="h-8 w-8 text-gray-400" />
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap mb-1">
                                  <p className="text-sm sm:text-base font-semibold text-gray-900 dark:text-white">
                                    Order #{order.orderNumber}
                                  </p>
                                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${getStatusColor(order.status)}`}>
                                    {getStatusIcon(order.status)}
                                    {order.status}
                                  </span>
                                </div>
                                <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
                                  {order.items.length} item{order.items.length !== 1 ? 's' : ''} • {order.organization.name}
                                </p>
                              </div>
                            </div>
                            <div className="flex-shrink-0 text-right">
                              <p className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">
                                ₹{order.total.toLocaleString('en-IN')}
                              </p>
                              <div className="flex items-center justify-end gap-1.5 mt-1">
                                {getPaymentStatusIcon(order.paymentStatus)}
                                <span className={`text-xs font-medium ${order.paymentStatus === 'PAID' ? 'text-green-600 dark:text-green-400' : order.paymentStatus === 'FAILED' ? 'text-red-600 dark:text-red-400' : 'text-amber-600 dark:text-amber-400'}`}>
                                  {order.paymentStatus === 'PAID' ? 'Paid' : order.paymentStatus === 'FAILED' ? 'Failed' : 'Pending'}
                                </span>
                              </div>
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Ungrouped Orders */}
          {groupedOrders.ungrouped.map((order) => (
            <Link
              key={order.id}
              href={`/customer/orders/${order.id}`}
              className="block bg-white dark:bg-white/5 rounded-lg border border-gray-200 dark:border-white/10 p-4 sm:p-6 hover:bg-gray-50 dark:hover:bg-white/10 transition-colors"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  {order.items[0]?.product.images[0] ? (
                    <img
                      src={order.items[0].product.images[0].url}
                      alt={order.items[0].product.name}
                      className="h-16 w-16 sm:h-20 sm:w-20 rounded-lg object-cover border border-gray-200 dark:border-white/10 flex-shrink-0"
                    />
                  ) : (
                    <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-lg bg-gray-200 dark:bg-gray-700 flex items-center justify-center flex-shrink-0">
                      <Package className="h-8 w-8 text-gray-400" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <p className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white">
                        Order #{order.orderNumber}
                      </p>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${getStatusColor(order.status)}`}>
                        {getStatusIcon(order.status)}
                        {order.status}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                      {order.items.length} item{order.items.length !== 1 ? 's' : ''} • {order.organization.name}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-500">
                      Placed on {new Date(order.createdAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                    </p>
                  </div>
                </div>
                <div className="flex-shrink-0 text-right">
                  <p className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white">
                    ₹{order.total.toLocaleString('en-IN')}
                  </p>
                  <div className="flex items-center justify-end gap-1.5 mt-1">
                    {getPaymentStatusIcon(order.paymentStatus)}
                    <span className={`text-xs font-medium ${order.paymentStatus === 'PAID' ? 'text-green-600 dark:text-green-400' : order.paymentStatus === 'FAILED' ? 'text-red-600 dark:text-red-400' : 'text-amber-600 dark:text-amber-400'}`}>
                      {order.paymentStatus === 'PAID' ? 'Paid' : order.paymentStatus === 'FAILED' ? 'Failed' : 'Payment Pending'}
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <PaginationSimple
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={total}
          itemsPerPage={pageSize}
          onPageChange={(page) => {
            const params = new URLSearchParams(searchParams.toString());
            params.set('page', String(page));
            router.push(`/customer/orders?${params.toString()}`);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}
    </div>
  );
}
