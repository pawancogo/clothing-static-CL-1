import { prisma } from '@/lib/db/prisma';
import { ShoppingBag, Package, RotateCcw, HelpCircle, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import { requireCustomerSession } from '@/lib/auth/customer-session';
import { Breadcrumbs } from '@/components/breadcrumbs';

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function CustomerDashboardPage() {
  const payload = await requireCustomerSession('/customer');
  const userId = payload.userId;

  // Fetch dashboard data
  const [
    recentOrders,
    pendingOrdersCount,
    totalSpent,
    activeReturnsCount,
    wishlistCount,
    activeTicketsCount,
  ] = await Promise.all([
    prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: {
        items: {
          include: {
            product: {
              include: {
                images: { take: 1 },
              },
            },
            variant: true,
          },
          take: 1,
        },
        organization: {
          select: { name: true },
        },
      },
    }),
    prisma.order.count({
      where: {
        userId,
        status: { in: ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED'] },
      },
    }),
    prisma.order.aggregate({
      where: {
        userId,
        paymentStatus: 'PAID',
      },
      _sum: {
        total: true,
      },
    }),
    prisma.return.count({
      where: {
        userId,
        status: { in: ['PENDING', 'APPROVED', 'PROCESSING'] },
      },
    }),
    prisma.wishlistItem.count({
      where: { userId },
    }),
    prisma.supportTicket.count({
      where: {
        userId,
        status: { in: ['OPEN', 'IN_PROGRESS', 'WAITING_CUSTOMER'] },
      },
    }),
  ]);

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { name: true, email: true },
  });

  const lifetimeSpent = totalSpent._sum.total?.toString() || '0';

  return (
    <div className="space-y-8">
      <Breadcrumbs
        items={[
          { label: 'Home', href: '/' },
          { label: 'Account' },
        ]}
      />
      {/* Welcome Section */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">
          Welcome back, {user?.name || 'Customer'}!
        </h1>
        <p className="mt-2 text-gray-600">
          Here's what's happening with your account
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          icon={ShoppingBag}
          label="Pending Orders"
          value={pendingOrdersCount.toString()}
          href="/customer/orders?status=PENDING"
          color="blue"
        />
        <StatCard
          icon={RotateCcw}
          label="Active Returns"
          value={activeReturnsCount.toString()}
          href="/customer/returns?status=PENDING"
          color="orange"
        />
        <StatCard
          icon={HelpCircle}
          label="Open Tickets"
          value={activeTicketsCount.toString()}
          href="/customer/support?status=OPEN"
          color="purple"
        />
        <StatCard
          icon={TrendingUp}
          label="Lifetime Spent"
          value={`₹${parseFloat(lifetimeSpent).toLocaleString('en-IN')}`}
          href="/customer/orders"
          color="green"
        />
      </div>

      {/* Recent Orders */}
      <div className="bg-white dark:bg-white/5 rounded-lg border border-gray-200 dark:border-white/10 shadow-sm">
        <div className="p-6 border-b border-gray-200 dark:border-white/10">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Recent Orders</h2>
            <Link
              href="/customer/orders"
              className="text-sm font-medium text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 hover:underline transition-all duration-200"
            >
              View all
            </Link>
          </div>
        </div>
        <div className="divide-y divide-gray-200 dark:divide-white/10 max-h-[600px] overflow-y-auto">
          {recentOrders.length === 0 ? (
            <div className="p-12 text-center">
              <Package className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-500" />
              <h3 className="mt-4 text-sm font-medium text-gray-900 dark:text-white">No orders yet</h3>
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                Start shopping to see your orders here
              </p>
              <Link
                href="/products"
                className="mt-6 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-purple-600 hover:bg-purple-700 transition-all duration-200"
              >
                Start Shopping
              </Link>
            </div>
          ) : (
            <>
              {recentOrders.slice(0, 5).map((order) => (
              <Link
                key={order.id}
                href={`/customer/orders/${order.id}`}
                  className="group relative block p-6 hover:bg-purple-50/50 dark:hover:bg-purple-500/10 transition-all duration-300 cursor-pointer border-l-4 border-transparent hover:border-purple-400 dark:hover:border-purple-500 hover:shadow-md"
              >
                  <div className="absolute inset-0 bg-gradient-to-r from-purple-500/0 to-purple-500/0 group-hover:from-purple-500/5 group-hover:to-transparent transition-all duration-300" />
                  <div className="relative flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    {order.items[0]?.product.images[0] && (
                        <div className="relative overflow-hidden rounded-lg ring-2 ring-transparent group-hover:ring-purple-300 dark:group-hover:ring-purple-500 transition-all duration-300">
                      <img
                        src={order.items[0].product.images[0].url}
                        alt={order.items[0].product.name}
                            className="h-16 w-16 object-cover group-hover:scale-110 transition-transform duration-300"
                      />
                        </div>
                    )}
                    <div>
                        <p className="text-sm font-semibold text-gray-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                        Order #{order.orderNumber}
                      </p>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-0.5">
                        {order.items.length} item{order.items.length !== 1 ? 's' : ''} • {order.organization?.name || 'Supplier'}
                      </p>
                        <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                        {new Date(order.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                      <p className="text-sm font-bold text-gray-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                        ₹{parseFloat(order.total.toString()).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                    <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold mt-2 transition-all duration-300 group-hover:scale-105 ${
                        order.status === 'DELIVERED'
                            ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                          : order.status === 'SHIPPED'
                            ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300'
                          : order.status === 'CANCELLED'
                            ? 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
                            : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300'
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>
                </div>
              </Link>
              ))}
              {recentOrders.length > 5 && (
                <div className="p-6 text-center border-t border-gray-200 dark:border-white/10 bg-gray-50/50 dark:bg-white/5">
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                    Showing 5 of {recentOrders.length} recent orders
                  </p>
                  <Link
                    href="/customer/orders"
                    className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-lg hover:bg-purple-700 transition-all duration-200"
                  >
                    View All Orders
                  </Link>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <QuickActionCard
          title="Track Order"
          description="Track your recent orders"
          href="/customer/orders"
          icon={Package}
        />
        <QuickActionCard
          title="Start Return"
          description="Return items from your orders"
          href="/customer/returns"
          icon={RotateCcw}
        />
        <QuickActionCard
          title="Get Help"
          description="Contact our support team"
          href="/customer/support"
          icon={HelpCircle}
        />
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  href,
  color,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  href: string;
  color: 'blue' | 'orange' | 'purple' | 'green';
}) {
  const colorClasses = {
    blue: 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400',
    orange: 'bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400',
    purple: 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400',
    green: 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400',
  };

  return (
    <Link
      href={href}
      className="group relative bg-white dark:bg-white/5 rounded-lg border-2 border-gray-200 dark:border-white/10 p-6 hover:shadow-xl dark:hover:shadow-2xl hover:border-purple-400 dark:hover:border-purple-500 hover:bg-purple-50/50 dark:hover:bg-purple-500/10  transition-all duration-300 cursor-pointer overflow-hidden"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-purple-500/0 to-purple-500/0 group-hover:from-purple-500/5 group-hover:to-purple-500/10 transition-all duration-300" />
      <div className="relative flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600 dark:text-gray-400 group-hover:text-purple-700 dark:group-hover:text-purple-300 transition-colors">{label}</p>
          <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">{value}</p>
        </div>
        <div className={`p-3 rounded-lg transition-all duration-300 group-hover:scale-110 group-hover:rotate-3 ${colorClasses[color]}`}>
          <Icon className="h-6 w-6" />
        </div>
      </div>
    </Link>
  );
}

function QuickActionCard({
  title,
  description,
  href,
  icon: Icon,
}: {
  title: string;
  description: string;
  href: string;
  icon: React.ElementType;
}) {
  return (
    <Link
      href={href}
      className="group relative bg-white dark:bg-white/5 rounded-lg border-2 border-gray-200 dark:border-white/10 p-6 hover:shadow-xl dark:hover:shadow-2xl hover:border-purple-400 dark:hover:border-purple-500 hover:bg-purple-50/50 dark:hover:bg-purple-500/10  transition-all duration-300 cursor-pointer overflow-hidden"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-purple-500/0 to-purple-500/0 group-hover:from-purple-500/5 group-hover:to-purple-500/10 transition-all duration-300" />
      <div className="relative flex items-start gap-4">
        <div className="p-3 bg-purple-50 dark:bg-purple-500/20 rounded-lg transition-all duration-300 group-hover:bg-purple-100 dark:group-hover:bg-purple-500/30 group-hover:scale-110 group-hover:rotate-3">
          <Icon className="h-6 w-6 text-purple-600 dark:text-purple-400" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">{title}</h3>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400 group-hover:text-gray-900 dark:group-hover:text-white transition-colors">{description}</p>
        </div>
      </div>
    </Link>
  );
}

