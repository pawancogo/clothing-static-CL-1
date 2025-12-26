import { prisma } from "@/lib/db/prisma";
import { requireSupplierSession } from "@/lib/auth/supplier-session";
import { Bell, CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import Link from "next/link";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

async function getNotifications(organizationId: string) {
  // Get notifications from various sources
  const [
    pendingOrders,
    pendingReturns,
    lowStockVariants,
    pendingPayouts,
  ] = await Promise.all([
    prisma.order.count({
      where: {
        organizationId,
        fulfillmentStatus: "PENDING",
      },
    }),
    prisma.return.count({
      where: {
        organizationId,
        status: "PENDING",
      },
    }),
    prisma.productVariant.count({
      where: {
        product: { organizationId },
        stockQuantity: { lte: 10 },
        isActive: true,
      },
    }),
    prisma.supplierPayout.count({
      where: {
        organizationId,
        status: "PENDING",
      },
    }),
  ]);

  const notifications = [
    ...(pendingOrders > 0 ? [{
      id: 'pending-orders',
      type: 'warning' as const,
      title: `${pendingOrders} orders pending fulfillment`,
      message: 'You have orders that need to be processed and shipped.',
      href: '/supplier/orders?status=PENDING',
      timestamp: new Date(),
    }] : []),
    ...(pendingReturns > 0 ? [{
      id: 'pending-returns',
      type: 'warning' as const,
      title: `${pendingReturns} returns pending review`,
      message: 'Customer returns are waiting for your review.',
      href: '/supplier/returns?status=PENDING',
      timestamp: new Date(),
    }] : []),
    ...(lowStockVariants > 0 ? [{
      id: 'low-stock',
      type: 'info' as const,
      title: `${lowStockVariants} variants running low on stock`,
      message: 'Some products are running low and may go out of stock soon.',
      href: '/supplier/inventory?status=low',
      timestamp: new Date(),
    }] : []),
    ...(pendingPayouts > 0 ? [{
      id: 'pending-payouts',
      type: 'info' as const,
      title: `${pendingPayouts} payout${pendingPayouts > 1 ? 's' : ''} pending`,
      message: 'You have payouts that are being processed.',
      href: '/supplier/payouts?status=PENDING',
      timestamp: new Date(),
    }] : []),
  ];

  return notifications;
}

export default async function SupplierNotificationsPage() {
  const payload = await requireSupplierSession("/supplier/notifications");
  const notifications = await getNotifications(payload.organizationId!);

  return (
    <div className="space-y-8">
      <section>
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
          Notifications
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-gray-900">Notifications</h1>
        <p className="mt-1 text-sm text-gray-600">
          Stay updated with important alerts and updates
        </p>
      </section>

      <section className="space-y-4">
        {notifications.length === 0 ? (
          <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center shadow-sm">
            <Bell className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">All caught up!</h3>
            <p className="text-sm text-gray-500">
              You don't have any notifications at the moment.
            </p>
          </div>
        ) : (
          notifications.map((notification) => {
            const type = notification.type as string;
            const Icon = type === 'warning' 
              ? AlertCircle 
              : type === 'success'
              ? CheckCircle2
              : Info;

            return (
              <Link
                key={notification.id}
                href={notification.href}
                className="block rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition-all hover:border-indigo-300 hover:shadow-md"
              >
                <div className="flex items-start gap-4">
                  <div className={`rounded-full p-3 ${
                    type === 'warning'
                      ? 'bg-yellow-100'
                      : type === 'success'
                      ? 'bg-green-100'
                      : 'bg-blue-100'
                  }`}>
                    <Icon className={`h-5 w-5 ${
                      type === 'warning'
                        ? 'text-yellow-600'
                        : type === 'success'
                        ? 'text-green-600'
                        : 'text-blue-600'
                    }`} />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">
                      {notification.title}
                    </h3>
                    <p className="text-sm text-gray-500 mb-2">
                      {notification.message}
                    </p>
                    <p className="text-xs text-gray-400">
                      {notification.timestamp.toLocaleString()}
                    </p>
                  </div>
                  <X className="h-5 w-5 text-gray-400 shrink-0" />
                </div>
              </Link>
            );
          })
        )}
      </section>
    </div>
  );
}

