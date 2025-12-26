import { prisma } from "@/lib/db/prisma";
import { getAuthTokenFromServer } from "@/lib/auth/server";
import { verifyToken } from "@/lib/auth/jwt";
import { userHasAdminRole } from "@/lib/auth/roles";
import { redirect } from "next/navigation";
import { 
  Bell, 
  AlertTriangle, 
  CheckCircle, 
  Info, 
  XCircle,
  Package,
  RotateCcw,
  HelpCircle,
  DollarSign,
  Users,
  Building2,
  ShoppingCart
} from "lucide-react";
import Link from "next/link";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

async function getAdminNotifications() {
  const [
    pendingSuppliers,
    pendingProducts,
    pendingReturns,
    pendingTickets,
    pendingPayouts,
    lowStockProducts,
    unverifiedUsers,
    recentOrders,
    failedPayments,
  ] = await Promise.all([
    // Pending Suppliers
    prisma.organization.count({
      where: { onboardingStatus: 'PENDING' },
    }),
    // Pending Products
    prisma.product.count({
      where: { status: 'PENDING_APPROVAL', deletedAt: null },
    }),
    // Pending Returns
    prisma.return.count({
      where: { status: 'PENDING' },
    }),
    // Pending Tickets
    prisma.supportTicket.count({
      where: { status: { in: ['OPEN', 'IN_PROGRESS'] } },
    }),
    // Pending Payouts
    prisma.supplierPayout.count({
      where: { status: 'PENDING' },
    }),
    // Low Stock Products
    prisma.productVariant.count({
      where: {
        stockQuantity: { lte: 10 },
        isActive: true,
        product: { deletedAt: null, isActive: true },
      },
    }),
    // Unverified Users
    prisma.user.count({
      where: {
        deletedAt: null,
        emailVerified: null,
      },
    }),
    // Recent Orders (last 24 hours)
    prisma.order.count({
      where: {
        createdAt: {
          gte: new Date(Date.now() - 24 * 60 * 60 * 1000),
        },
      },
    }),
    // Failed Payments
    prisma.payment.count({
      where: {
        status: 'FAILED',
        createdAt: {
          gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        },
      },
    }),
  ]);

  const notifications = [
    {
      id: 'pending-suppliers',
      type: 'warning' as const,
      title: `${pendingSuppliers} suppliers pending approval`,
      message: 'New supplier onboarding requests require review.',
      href: '/admin/suppliers?onboardingStatus=PENDING',
      count: pendingSuppliers,
      icon: Building2,
      priority: 'high' as const,
    },
    {
      id: 'pending-products',
      type: 'info' as const,
      title: `${pendingProducts} products pending approval`,
      message: 'Products are waiting for admin approval.',
      href: '/admin/products?status=PENDING_APPROVAL',
      count: pendingProducts,
      icon: Package,
      priority: 'medium' as const,
    },
    {
      id: 'pending-returns',
      type: 'warning' as const,
      title: `${pendingReturns} returns pending review`,
      message: 'Customer returns need to be processed.',
      href: '/admin/returns?status=PENDING',
      count: pendingReturns,
      icon: RotateCcw,
      priority: 'high' as const,
    },
    {
      id: 'pending-tickets',
      type: 'info' as const,
      title: `${pendingTickets} open support tickets`,
      message: 'Support tickets require attention.',
      href: '/admin/support?status=OPEN',
      count: pendingTickets,
      icon: HelpCircle,
      priority: 'medium' as const,
    },
    {
      id: 'pending-payouts',
      type: 'info' as const,
      title: `${pendingPayouts} payouts pending`,
      message: 'Supplier payouts are waiting to be processed.',
      href: '/admin/finance?type=payouts&status=PENDING',
      count: pendingPayouts,
      icon: DollarSign,
      priority: 'medium' as const,
    },
    {
      id: 'low-stock',
      type: 'warning' as const,
      title: `${lowStockProducts} products running low on stock`,
      message: 'Some products may go out of stock soon.',
      href: '/admin/products?filter=lowStock',
      count: lowStockProducts,
      icon: Package,
      priority: 'low' as const,
    },
    {
      id: 'unverified-users',
      type: 'info' as const,
      title: `${unverifiedUsers} unverified users`,
      message: 'Users have not verified their email addresses.',
      href: '/admin/users?emailVerified=false',
      count: unverifiedUsers,
      icon: Users,
      priority: 'low' as const,
    },
    {
      id: 'recent-orders',
      type: 'success' as const,
      title: `${recentOrders} orders in last 24 hours`,
      message: 'New orders have been placed.',
      href: '/admin/orders',
      count: recentOrders,
      icon: ShoppingCart,
      priority: 'low' as const,
    },
    {
      id: 'failed-payments',
      type: 'error' as const,
      title: `${failedPayments} failed payments (last 7 days)`,
      message: 'Some payment transactions have failed.',
      href: '/admin/payments?status=FAILED',
      count: failedPayments,
      icon: XCircle,
      priority: 'high' as const,
    },
  ].filter((n) => n.count > 0);

  // Sort by priority and count
  notifications.sort((a, b) => {
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    }
    return b.count - a.count;
  });

  return notifications;
}

export default async function AdminNotificationsPage() {
  const token = await getAuthTokenFromServer();
  if (!token) {
    redirect('/auth/login?reason=unauthenticated');
  }

  const payload = verifyToken(token);
  if (!payload || !userHasAdminRole(payload.roles)) {
    redirect('/auth/login?reason=forbidden');
  }

  const notifications = await getAdminNotifications();

  const getIcon = (type: string) => {
    switch (type) {
      case 'error':
        return XCircle;
      case 'warning':
        return AlertTriangle;
      case 'success':
        return CheckCircle;
      default:
        return Info;
    }
  };

  const getColorClasses = (type: string) => {
    switch (type) {
      case 'error':
        return 'bg-red-50 border-red-200 text-red-800';
      case 'warning':
        return 'bg-orange-50 border-orange-200 text-orange-800';
      case 'success':
        return 'bg-green-50 border-green-200 text-green-800';
      default:
        return 'bg-blue-50 border-blue-200 text-blue-800';
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
          Notifications
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-gray-900">
          Platform Notifications
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Stay updated with important alerts and platform activity
        </p>
      </div>

      {notifications.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center shadow-sm">
          <Bell className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            All caught up!
          </h3>
          <p className="text-sm text-gray-500">
            You don't have any notifications at the moment.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {notifications.map((notification) => {
            const Icon = notification.icon;
            const NotificationIcon = getIcon(notification.type);
            const colorClasses = getColorClasses(notification.type);

            return (
              <Link
                key={notification.id}
                href={notification.href}
                className="block"
              >
                <div
                  className={`rounded-xl border p-6 transition-all hover:shadow-md ${colorClasses}`}
                >
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0">
                      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-white">
                        <Icon className="h-6 w-6" />
                      </div>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold">
                          {notification.title}
                        </h3>
                        <div className="flex items-center gap-2">
                          <NotificationIcon className="h-5 w-5" />
                          <span className="text-2xl font-bold">
                            {notification.count}
                          </span>
                        </div>
                      </div>
                      <p className="mt-2 text-sm opacity-90">
                        {notification.message}
                      </p>
                      <div className="mt-3 flex items-center gap-2">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            notification.priority === 'high'
                              ? 'bg-red-100 text-red-800'
                              : notification.priority === 'medium'
                              ? 'bg-orange-100 text-orange-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}
                        >
                          {notification.priority} priority
                        </span>
                        <span className="text-xs text-gray-500">
                          Click to view →
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Quick Stats Summary */}
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Notification Summary
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center p-4 rounded-lg bg-red-50">
            <p className="text-2xl font-bold text-red-600">
              {notifications.filter((n) => n.priority === 'high').length}
            </p>
            <p className="text-sm text-gray-600 mt-1">High Priority</p>
          </div>
          <div className="text-center p-4 rounded-lg bg-orange-50">
            <p className="text-2xl font-bold text-orange-600">
              {notifications.filter((n) => n.priority === 'medium').length}
            </p>
            <p className="text-sm text-gray-600 mt-1">Medium Priority</p>
          </div>
          <div className="text-center p-4 rounded-lg bg-gray-50">
            <p className="text-2xl font-bold text-gray-600">
              {notifications.filter((n) => n.priority === 'low').length}
            </p>
            <p className="text-sm text-gray-600 mt-1">Low Priority</p>
          </div>
          <div className="text-center p-4 rounded-lg bg-indigo-50">
            <p className="text-2xl font-bold text-indigo-600">
              {notifications.length}
            </p>
            <p className="text-sm text-gray-600 mt-1">Total Alerts</p>
          </div>
        </div>
      </div>
    </div>
  );
}

