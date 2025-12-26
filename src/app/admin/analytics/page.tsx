import { prisma } from "@/lib/db/prisma";
import { getAuthTokenFromServer } from "@/lib/auth/server";
import { verifyToken } from "@/lib/auth/jwt";
import { userHasAdminRole } from "@/lib/auth/roles";
import { redirect } from "next/navigation";
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  ShoppingCart, 
  Users, 
  Package,
  Building2,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  Download
} from "lucide-react";
import Link from "next/link";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

async function getAdminAnalytics(dateRange: '7d' | '30d' | '90d' | '1y' = '30d') {
  const now = new Date();
  let startDate: Date;
  
  switch (dateRange) {
    case '7d':
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      break;
    case '30d':
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      break;
    case '90d':
      startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
      break;
    case '1y':
      startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
      break;
  }

  const [
    totalRevenue,
    periodRevenue,
    previousPeriodRevenue,
    totalOrders,
    periodOrders,
    previousPeriodOrders,
    totalUsers,
    periodUsers,
    previousPeriodUsers,
    totalSuppliers,
    activeSuppliers,
    totalProducts,
    activeProducts,
    pendingProducts,
    revenueByStatus,
    revenueBySupplier,
    ordersByDay,
    usersByDay,
    topProducts,
    topSuppliers,
    lowStockProducts,
    pendingReturns,
    pendingTickets,
    pendingPayouts,
  ] = await Promise.all([
    // Total Revenue
    prisma.order.aggregate({
      where: { paymentStatus: 'PAID' },
      _sum: { total: true },
    }),
    // Period Revenue
    prisma.order.aggregate({
      where: {
        paymentStatus: 'PAID',
        createdAt: { gte: startDate },
      },
      _sum: { total: true },
    }),
    // Previous Period Revenue (for comparison)
    prisma.order.aggregate({
      where: {
        paymentStatus: 'PAID',
        createdAt: {
          gte: new Date(startDate.getTime() - (now.getTime() - startDate.getTime())),
          lt: startDate,
        },
      },
      _sum: { total: true },
    }),
    // Total Orders
    prisma.order.count(),
    // Period Orders
    prisma.order.count({
      where: { createdAt: { gte: startDate } },
    }),
    // Previous Period Orders
    prisma.order.count({
      where: {
        createdAt: {
          gte: new Date(startDate.getTime() - (now.getTime() - startDate.getTime())),
          lt: startDate,
        },
      },
    }),
    // Total Users
    prisma.user.count({ where: { deletedAt: null } }),
    // Period Users
    prisma.user.count({
      where: {
        deletedAt: null,
        createdAt: { gte: startDate },
      },
    }),
    // Previous Period Users
    prisma.user.count({
      where: {
        deletedAt: null,
        createdAt: {
          gte: new Date(startDate.getTime() - (now.getTime() - startDate.getTime())),
          lt: startDate,
        },
      },
    }),
    // Total Suppliers
    prisma.organization.count(),
    // Active Suppliers
    prisma.organization.count({
      where: { status: 'ACTIVE', onboardingStatus: 'APPROVED' },
    }),
    // Total Products
    prisma.product.count({ where: { deletedAt: null } }),
    // Active Products
    prisma.product.count({
      where: { deletedAt: null, isActive: true, status: 'APPROVED' },
    }),
    // Pending Products
    prisma.product.count({
      where: { deletedAt: null, status: 'PENDING_APPROVAL' },
    }),
    // Revenue by Status
    prisma.order.groupBy({
      by: ['status'],
      where: { createdAt: { gte: startDate } },
      _sum: { total: true },
      _count: true,
    }),
    // Revenue by Supplier (Top 10)
    prisma.order.groupBy({
      by: ['organizationId'],
      where: {
        paymentStatus: 'PAID',
        createdAt: { gte: startDate },
      },
      _sum: { total: true },
      _count: true,
      orderBy: { _sum: { total: 'desc' } },
      take: 10,
    }),
    // Orders by Day (last 30 days for chart)
    prisma.$queryRaw<Array<{ date: string; count: number; revenue: number }>>`
      SELECT 
        DATE("createdAt") as date,
        COUNT(*)::int as count,
        COALESCE(SUM(CASE WHEN "paymentStatus" = 'PAID' THEN total ELSE 0 END), 0)::decimal as revenue
      FROM "orders"
      WHERE "createdAt" >= ${new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)}
      GROUP BY DATE("createdAt")
      ORDER BY date ASC
    `,
    // Users by Day (last 30 days)
    prisma.$queryRaw<Array<{ date: string; count: number }>>`
      SELECT 
        DATE("createdAt") as date,
        COUNT(*)::int as count
      FROM "users"
      WHERE "deletedAt" IS NULL
        AND "createdAt" >= ${new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)}
      GROUP BY DATE("createdAt")
      ORDER BY date ASC
    `,
    // Top Products
    prisma.product.findMany({
      where: { deletedAt: null },
      include: {
        _count: {
          select: { orderItems: true },
        },
        organization: {
          select: { name: true },
        },
      },
      orderBy: {
        orderItems: {
          _count: 'desc',
        },
      },
      take: 10,
    }),
    // Top Suppliers by Revenue
    prisma.organization.findMany({
      where: { status: 'ACTIVE' },
      include: {
        _count: {
          select: { orders: true },
        },
      },
      take: 10,
    }),
    // Low Stock Products
    prisma.productVariant.count({
      where: {
        stockQuantity: { lte: 10 },
        isActive: true,
        product: { deletedAt: null, isActive: true },
      },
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
  ]);

  // Get supplier names for revenue by supplier
  const supplierRevenue = await Promise.all(
    revenueBySupplier.map(async (item) => {
      const org = await prisma.organization.findUnique({
        where: { id: item.organizationId },
        select: { name: true },
      });
      return {
        ...item,
        supplierName: org?.name || 'Unknown',
        revenue: Number(item._sum.total || 0),
        orderCount: item._count,
      };
    })
  );

  const totalRev = Number(totalRevenue._sum.total || 0);
  const periodRev = Number(periodRevenue._sum.total || 0);
  const prevPeriodRev = Number(previousPeriodRevenue._sum.total || 0);
  
  const revenueGrowth = prevPeriodRev > 0
    ? ((periodRev - prevPeriodRev) / prevPeriodRev) * 100
    : periodRev > 0 ? 100 : 0;

  const orderGrowth = previousPeriodOrders > 0
    ? ((periodOrders - previousPeriodOrders) / previousPeriodOrders) * 100
    : periodOrders > 0 ? 100 : 0;

  const userGrowth = previousPeriodUsers > 0
    ? ((periodUsers - previousPeriodUsers) / previousPeriodUsers) * 100
    : periodUsers > 0 ? 100 : 0;

  return {
    revenue: {
      total: totalRev,
      period: periodRev,
      growth: revenueGrowth,
    },
    orders: {
      total: totalOrders,
      period: periodOrders,
      growth: orderGrowth,
    },
    users: {
      total: totalUsers,
      period: periodUsers,
      growth: userGrowth,
    },
    suppliers: {
      total: totalSuppliers,
      active: activeSuppliers,
    },
    products: {
      total: totalProducts,
      active: activeProducts,
      pending: pendingProducts,
    },
    alerts: {
      lowStock: lowStockProducts,
      pendingReturns,
      pendingTickets,
      pendingPayouts,
    },
    revenueByStatus,
    supplierRevenue,
    ordersByDay: ordersByDay.map((item) => ({
      date: item.date,
      orders: Number(item.count),
      revenue: Number(item.revenue),
    })),
    usersByDay: usersByDay.map((item) => ({
      date: item.date,
      count: Number(item.count),
    })),
    topProducts: topProducts.map((p) => ({
      id: p.id,
      name: p.name,
      supplier: p.organization.name,
      orderCount: p._count.orderItems,
    })),
  };
}

type SearchParams = {
  range?: '7d' | '30d' | '90d' | '1y';
};

export default async function AdminAnalyticsPage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams> | SearchParams;
}) {
  const token = await getAuthTokenFromServer();
  if (!token) {
    redirect('/auth/login?reason=unauthenticated');
  }

  const payload = verifyToken(token);
  if (!payload || !userHasAdminRole(payload.roles)) {
    redirect('/auth/login?reason=forbidden');
  }

  const resolvedSearchParams = searchParams instanceof Promise
    ? await searchParams
    : (searchParams || {});

  const dateRange = resolvedSearchParams.range || '30d';
  const analytics = await getAdminAnalytics(dateRange);

  const dateRangeOptions = [
    { value: '7d', label: 'Last 7 days' },
    { value: '30d', label: 'Last 30 days' },
    { value: '90d', label: 'Last 90 days' },
    { value: '1y', label: 'Last year' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
            Analytics & Insights
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-gray-900">
            Platform Analytics
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Comprehensive metrics and insights across the entire platform
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white p-1">
            {dateRangeOptions.map((option) => (
              <Link
                key={option.value}
                href={`/admin/analytics?range=${option.value}`}
                className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                  dateRange === option.value
                    ? 'bg-indigo-600 text-white'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                {option.label}
              </Link>
            ))}
          </div>
          <Link
            href={`/api/admin/analytics/export?range=${dateRange}`}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50"
          >
            <Download className="h-4 w-4" />
            Export
          </Link>
        </div>
      </div>

      {/* Key Metrics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Total Revenue"
          value={`₹${analytics.revenue.total.toLocaleString('en-IN')}`}
          periodValue={`₹${analytics.revenue.period.toLocaleString('en-IN')}`}
          growth={analytics.revenue.growth}
          icon={DollarSign}
          color="green"
        />
        <MetricCard
          label="Total Orders"
          value={analytics.orders.total.toLocaleString()}
          periodValue={analytics.orders.period.toLocaleString()}
          growth={analytics.orders.growth}
          icon={ShoppingCart}
          color="blue"
        />
        <MetricCard
          label="Total Users"
          value={analytics.users.total.toLocaleString()}
          periodValue={analytics.users.period.toLocaleString()}
          growth={analytics.users.growth}
          icon={Users}
          color="purple"
        />
        <MetricCard
          label="Active Suppliers"
          value={analytics.suppliers.active.toLocaleString()}
          periodValue={`${analytics.suppliers.total} total`}
          icon={Building2}
          color="orange"
        />
      </section>

      {/* Alerts & Quick Actions */}
      {(analytics.alerts.lowStock > 0 ||
        analytics.alerts.pendingReturns > 0 ||
        analytics.alerts.pendingTickets > 0 ||
        analytics.alerts.pendingPayouts > 0) && (
        <section className="rounded-2xl border border-orange-200 bg-orange-50 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Action Required
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {analytics.alerts.lowStock > 0 && (
              <AlertCard
                label="Low Stock Products"
                count={analytics.alerts.lowStock}
                href="/admin/products?filter=lowStock"
                color="orange"
              />
            )}
            {analytics.alerts.pendingReturns > 0 && (
              <AlertCard
                label="Pending Returns"
                count={analytics.alerts.pendingReturns}
                href="/admin/returns?status=PENDING"
                color="red"
              />
            )}
            {analytics.alerts.pendingTickets > 0 && (
              <AlertCard
                label="Open Support Tickets"
                count={analytics.alerts.pendingTickets}
                href="/admin/support?status=OPEN"
                color="blue"
              />
            )}
            {analytics.alerts.pendingPayouts > 0 && (
              <AlertCard
                label="Pending Payouts"
                count={analytics.alerts.pendingPayouts}
                href="/admin/finance?type=payouts&status=PENDING"
                color="purple"
              />
            )}
          </div>
        </section>
      )}

      {/* Charts Section */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue & Orders Chart */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Revenue & Orders Trend
          </h2>
          <div className="h-64 flex items-center justify-center border-2 border-dashed border-gray-200 rounded-lg">
            <div className="text-center">
              <TrendingUp className="h-12 w-12 text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-gray-500">
                Chart visualization coming soon
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {analytics.ordersByDay.length} data points available
              </p>
            </div>
          </div>
        </div>

        {/* User Growth Chart */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            User Growth
          </h2>
          <div className="h-64 flex items-center justify-center border-2 border-dashed border-gray-200 rounded-lg">
            <div className="text-center">
              <Users className="h-12 w-12 text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-gray-500">
                Chart visualization coming soon
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {analytics.usersByDay.length} data points available
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Top Performers */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Products */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Top Products
          </h2>
          <div className="space-y-3">
            {analytics.topProducts.slice(0, 5).map((product, index) => (
              <div
                key={product.id}
                className="flex items-center justify-between p-3 rounded-lg bg-gray-50"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-indigo-600 font-semibold text-sm">
                    {index + 1}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {product.name}
                    </p>
                    <p className="text-xs text-gray-500">{product.supplier}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-gray-900">
                    {product.orderCount}
                  </p>
                  <p className="text-xs text-gray-500">orders</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Suppliers */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Top Suppliers by Revenue
          </h2>
          <div className="space-y-3">
            {analytics.supplierRevenue.slice(0, 5).map((supplier, index) => (
              <div
                key={supplier.organizationId}
                className="flex items-center justify-between p-3 rounded-lg bg-gray-50"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-100 text-green-600 font-semibold text-sm">
                    {index + 1}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {supplier.supplierName}
                    </p>
                    <p className="text-xs text-gray-500">
                      {supplier.orderCount} orders
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-gray-900">
                    ₹{supplier.revenue.toLocaleString('en-IN')}
                  </p>
                  <p className="text-xs text-gray-500">revenue</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Revenue by Status */}
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Revenue by Order Status
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
          {analytics.revenueByStatus.map((item) => (
            <div
              key={item.status}
              className="p-4 rounded-lg bg-gray-50 text-center"
            >
              <p className="text-xs font-medium text-gray-500 uppercase mb-1">
                {item.status}
              </p>
              <p className="text-lg font-semibold text-gray-900">
                ₹{Number(item._sum.total || 0).toLocaleString('en-IN')}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {item._count} orders
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function MetricCard({
  label,
  value,
  periodValue,
  growth,
  icon: Icon,
  color,
}: {
  label: string;
  value: string;
  periodValue?: string;
  growth?: number;
  icon: React.ElementType;
  color: 'green' | 'blue' | 'purple' | 'orange';
}) {
  const colorClasses = {
    green: 'bg-green-50 text-green-600',
    blue: 'bg-blue-50 text-blue-600',
    purple: 'bg-purple-50 text-purple-600',
    orange: 'bg-orange-50 text-orange-600',
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white px-5 py-6 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{label}</p>
          <p className="mt-3 text-3xl font-semibold text-gray-900">{value}</p>
          {periodValue && (
            <p className="mt-1 text-xs text-gray-500">{periodValue} this period</p>
          )}
          {growth !== undefined && (
            <div className="mt-2 flex items-center gap-1">
              {growth >= 0 ? (
                <>
                  <ArrowUpRight className="h-4 w-4 text-green-600" />
                  <span className="text-sm font-medium text-green-600">
                    {growth.toFixed(1)}%
                  </span>
                </>
              ) : (
                <>
                  <ArrowDownRight className="h-4 w-4 text-red-600" />
                  <span className="text-sm font-medium text-red-600">
                    {Math.abs(growth).toFixed(1)}%
                  </span>
                </>
              )}
            </div>
          )}
        </div>
        <div className={`p-3 rounded-lg ${colorClasses[color]}`}>
          <Icon className="h-6 w-6" />
        </div>
      </div>
    </div>
  );
}

function AlertCard({
  label,
  count,
  href,
  color,
}: {
  label: string;
  count: number;
  href: string;
  color: 'orange' | 'red' | 'blue' | 'purple';
}) {
  const colorClasses = {
    orange: 'bg-orange-100 text-orange-700 border-orange-200',
    red: 'bg-red-100 text-red-700 border-red-200',
    blue: 'bg-blue-100 text-blue-700 border-blue-200',
    purple: 'bg-purple-100 text-purple-700 border-purple-200',
  };

  return (
    <Link
      href={href}
      className={`flex items-center justify-between p-4 rounded-lg border ${colorClasses[color]} hover:opacity-80 transition-opacity`}
    >
      <span className="text-sm font-medium">{label}</span>
      <span className="text-xl font-bold">{count}</span>
    </Link>
  );
}

