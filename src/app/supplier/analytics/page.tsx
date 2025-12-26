import { prisma } from "@/lib/db/prisma";
import { requireSupplierSession } from "@/lib/auth/supplier-session";
import { TrendingUp, TrendingDown, DollarSign, ShoppingCart, Package, Users } from "lucide-react";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

async function getAnalytics(organizationId: string) {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - 7);

  const [
    totalRevenue,
    monthlyRevenue,
    lastMonthRevenue,
    weeklyRevenue,
    totalOrders,
    monthlyOrders,
    lastMonthOrders,
    weeklyOrders,
    totalProducts,
    activeProducts,
    totalCustomers,
    monthlyCustomers,
    topProducts,
    revenueByStatus,
  ] = await Promise.all([
    prisma.order.aggregate({
      where: {
        organizationId,
        paymentStatus: "PAID",
      },
      _sum: { total: true },
      _count: true,
    }),
    prisma.order.aggregate({
      where: {
        organizationId,
        paymentStatus: "PAID",
        createdAt: { gte: startOfMonth },
      },
      _sum: { total: true },
      _count: true,
    }),
    prisma.order.aggregate({
      where: {
        organizationId,
        paymentStatus: "PAID",
        createdAt: { gte: startOfLastMonth, lte: endOfLastMonth },
      },
      _sum: { total: true },
      _count: true,
    }),
    prisma.order.aggregate({
      where: {
        organizationId,
        paymentStatus: "PAID",
        createdAt: { gte: startOfWeek },
      },
      _sum: { total: true },
      _count: true,
    }),
    prisma.order.count({ where: { organizationId } }),
    prisma.order.count({
      where: {
        organizationId,
        createdAt: { gte: startOfMonth },
      },
    }),
    prisma.order.count({
      where: {
        organizationId,
        createdAt: { gte: startOfLastMonth, lte: endOfLastMonth },
      },
    }),
    prisma.order.count({
      where: {
        organizationId,
        createdAt: { gte: startOfWeek },
      },
    }),
    prisma.product.count({ where: { organizationId } }),
    prisma.product.count({
      where: {
        organizationId,
        isActive: true,
        status: "APPROVED",
      },
    }),
    prisma.order.findMany({
      where: { organizationId },
      select: { userId: true },
      distinct: ["userId"],
    }),
    prisma.order.findMany({
      where: {
        organizationId,
        createdAt: { gte: startOfMonth },
      },
      select: { userId: true },
      distinct: ["userId"],
    }),
    prisma.product.findMany({
      where: { organizationId },
      include: {
        _count: {
          select: {
            orderItems: true,
          },
        },
      },
      orderBy: {
        orderItems: {
          _count: "desc",
        },
      },
      take: 10,
    }),
    prisma.order.groupBy({
      by: ["status"],
      where: { organizationId },
      _count: true,
      _sum: {
        total: true,
      },
    }),
  ]);

  const revenue = Number(totalRevenue._sum.total || 0);
  const monthlyRev = Number(monthlyRevenue._sum.total || 0);
  const lastMonthRev = Number(lastMonthRevenue._sum.total || 0);
  const weeklyRev = Number(weeklyRevenue._sum.total || 0);
  
  const revenueGrowth = lastMonthRev > 0 
    ? ((monthlyRev - lastMonthRev) / lastMonthRev * 100)
    : monthlyRev > 0 ? 100 : 0;

  const orderGrowth = lastMonthOrders > 0
    ? ((monthlyOrders - lastMonthOrders) / lastMonthOrders * 100)
    : monthlyOrders > 0 ? 100 : 0;

  return {
    revenue: {
      total: revenue,
      monthly: monthlyRev,
      weekly: weeklyRev,
      growth: revenueGrowth,
    },
    orders: {
      total: totalOrders,
      monthly: monthlyOrders,
      weekly: weeklyOrders,
      growth: orderGrowth,
    },
    products: {
      total: totalProducts,
      active: activeProducts,
    },
    customers: {
      total: totalCustomers.length,
      monthly: monthlyCustomers.length,
    },
    topProducts,
    revenueByStatus,
  };
}

export default async function SupplierAnalyticsPage() {
  const payload = await requireSupplierSession("/supplier/analytics");
  const analytics = await getAnalytics(payload.organizationId!);

  return (
    <div className="space-y-8">
      <section>
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
          Analytics & Insights
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-gray-900">Analytics Dashboard</h1>
        <p className="mt-1 text-sm text-gray-600">
          Track your performance, revenue, and growth metrics
        </p>
      </section>

      {/* Key Metrics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-gray-200 bg-white px-5 py-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Total Revenue</p>
              <p className="mt-3 text-3xl font-semibold text-gray-900">
                ₹{analytics.revenue.total.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </p>
              <div className="mt-2 flex items-center gap-1">
                {analytics.revenue.growth >= 0 ? (
                  <>
                    <TrendingUp className="h-4 w-4 text-green-600" />
                    <span className="text-sm font-medium text-green-600">
                      {analytics.revenue.growth.toFixed(1)}% vs last month
                    </span>
                  </>
                ) : (
                  <>
                    <TrendingDown className="h-4 w-4 text-red-600" />
                    <span className="text-sm font-medium text-red-600">
                      {Math.abs(analytics.revenue.growth).toFixed(1)}% vs last month
                    </span>
                  </>
                )}
              </div>
            </div>
            <DollarSign className="h-8 w-8 text-indigo-600" />
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white px-5 py-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Total Orders</p>
              <p className="mt-3 text-3xl font-semibold text-gray-900">
                {analytics.orders.total}
              </p>
              <div className="mt-2 flex items-center gap-1">
                {analytics.orders.growth >= 0 ? (
                  <>
                    <TrendingUp className="h-4 w-4 text-green-600" />
                    <span className="text-sm font-medium text-green-600">
                      {analytics.orders.growth.toFixed(1)}% vs last month
                    </span>
                  </>
                ) : (
                  <>
                    <TrendingDown className="h-4 w-4 text-red-600" />
                    <span className="text-sm font-medium text-red-600">
                      {Math.abs(analytics.orders.growth).toFixed(1)}% vs last month
                    </span>
                  </>
                )}
              </div>
            </div>
            <ShoppingCart className="h-8 w-8 text-indigo-600" />
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white px-5 py-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Active Products</p>
              <p className="mt-3 text-3xl font-semibold text-gray-900">
                {analytics.products.active}
              </p>
              <p className="mt-2 text-sm text-gray-500">
                {analytics.products.total} total products
              </p>
            </div>
            <Package className="h-8 w-8 text-indigo-600" />
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white px-5 py-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Customers</p>
              <p className="mt-3 text-3xl font-semibold text-gray-900">
                {analytics.customers.total}
              </p>
              <p className="mt-2 text-sm text-gray-500">
                {analytics.customers.monthly} this month
              </p>
            </div>
            <Users className="h-8 w-8 text-indigo-600" />
          </div>
        </div>
      </section>

      {/* Revenue Breakdown */}
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">Revenue by Order Status</h2>
        <div className="space-y-4">
          {analytics.revenueByStatus.map((status) => (
            <div key={status.status} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-3 w-3 rounded-full bg-indigo-600"></div>
                <span className="text-sm font-medium text-gray-700">
                  {status.status.replace(/_/g, ' ')}
                </span>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold text-gray-900">
                  ₹{Number(status._sum.total || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                </p>
                <p className="text-xs text-gray-500">{status._count} orders</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Top Products */}
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">Top Performing Products</h2>
        <div className="space-y-4">
          {analytics.topProducts.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-8">
              No product sales data available yet.
            </p>
          ) : (
            analytics.topProducts.map((product, idx) => (
              <div key={product.id} className="flex items-center justify-between rounded-lg border border-gray-100 px-4 py-3">
                <div className="flex items-center gap-4">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-600">
                    {idx + 1}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-900">{product.name}</p>
                    <p className="text-xs text-gray-500">{product.slug}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-gray-900">
                    {product._count.orderItems} orders
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

