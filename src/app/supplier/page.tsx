import { prisma } from "@/lib/db/prisma";
import { requireSupplierSession } from "@/lib/auth/supplier-session";
import Link from "next/link";
import { 
  Package, 
  ShoppingCart, 
  DollarSign, 
  TrendingUp, 
  AlertCircle,
  CheckCircle2,
  Clock,
  RotateCcw,
  User,
  Building2
} from "lucide-react";

async function getSupplierStats(organizationId: string) {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

  const [
    productCount,
    activeProductCount,
    variantCount,
    lowStockVariants,
    orderCount,
    pendingOrders,
    processingOrders,
    shippedOrders,
    deliveredOrders,
    returnCount,
    pendingReturns,
    totalRevenue,
    monthlyRevenue,
    lastMonthRevenue,
    recentOrders,
    topProducts,
    organization
  ] = await Promise.all([
    prisma.product.count({ where: { organizationId } }),
    prisma.product.count({ 
      where: { 
        organizationId,
        isActive: true,
        status: "APPROVED"
      } 
    }),
    prisma.productVariant.count({ 
      where: { product: { organizationId } } 
    }),
    prisma.productVariant.count({
      where: {
        product: { organizationId },
        stockQuantity: { lte: 10 },
        isActive: true,
      },
    }),
    prisma.order.count({ where: { organizationId } }),
    prisma.order.count({
      where: {
        organizationId,
        fulfillmentStatus: "PENDING",
      },
    }),
    prisma.order.count({
      where: {
        organizationId,
        fulfillmentStatus: "PROCESSING",
      },
    }),
    prisma.order.count({
      where: {
        organizationId,
        fulfillmentStatus: "SHIPPED",
      },
    }),
    prisma.order.count({
      where: {
        organizationId,
        fulfillmentStatus: "DELIVERED",
      },
    }),
    prisma.return.count({ where: { organizationId } }),
    prisma.return.count({
      where: {
        organizationId,
        status: "PENDING",
      },
    }),
    prisma.order.aggregate({
      where: {
        organizationId,
        paymentStatus: "PAID",
      },
      _sum: {
        total: true,
      },
    }),
    prisma.order.aggregate({
      where: {
        organizationId,
        paymentStatus: "PAID",
        createdAt: { gte: startOfMonth },
      },
      _sum: {
        total: true,
      },
    }),
    prisma.order.aggregate({
      where: {
        organizationId,
        paymentStatus: "PAID",
        createdAt: { gte: startOfLastMonth, lte: endOfLastMonth },
      },
      _sum: {
        total: true,
      },
    }),
    prisma.order.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: {
        user: {
          select: {
            name: true,
            email: true,
          },
        },
        items: {
          take: 1,
          include: {
            product: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    }),
    prisma.product.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: {
        category: {
          select: {
            name: true,
          },
        },
        _count: {
          select: {
            variants: true,
            orderItems: true,
          },
        },
      },
    }),
    prisma.organization.findUnique({
      where: { id: organizationId },
      select: {
        status: true,
        onboardingStatus: true,
      },
    }),
  ]);

  const revenue = Number(totalRevenue._sum.total || 0);
  const monthlyRev = Number(monthlyRevenue._sum.total || 0);
  const lastMonthRev = Number(lastMonthRevenue._sum.total || 0);
  const revenueGrowth = lastMonthRev > 0 
    ? ((monthlyRev - lastMonthRev) / lastMonthRev * 100).toFixed(1)
    : monthlyRev > 0 ? "100" : "0";

  return {
    cards: [
      { 
        label: "Total Revenue", 
        value: `₹${revenue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`,
        helper: `₹${monthlyRev.toLocaleString('en-IN', { maximumFractionDigits: 0 })} this month`,
        icon: DollarSign,
        trend: revenueGrowth,
        href: "/supplier/payouts",
      },
      { 
        label: "Active Products", 
        value: activeProductCount.toString(),
        helper: `${productCount} total, ${variantCount} variants`,
        icon: Package,
        href: "/supplier/products",
      },
      { 
        label: "Orders", 
        value: orderCount.toString(),
        helper: `${pendingOrders} pending, ${processingOrders} processing`,
        icon: ShoppingCart,
        href: "/supplier/orders",
      },
      { 
        label: "Returns", 
        value: returnCount.toString(),
        helper: `${pendingReturns} pending review`,
        icon: RotateCcw,
        href: "/supplier/returns",
      },
    ],
    alerts: [
      ...(lowStockVariants > 0 ? [{
        type: "warning" as const,
        message: `${lowStockVariants} product variants are running low on stock`,
        href: "/supplier/inventory",
      }] : []),
      ...(pendingOrders > 0 ? [{
        type: "info" as const,
        message: `${pendingOrders} orders are pending fulfillment`,
        href: "/supplier/orders?status=PENDING",
      }] : []),
      ...(pendingReturns > 0 ? [{
        type: "warning" as const,
        message: `${pendingReturns} returns are pending review`,
        href: "/supplier/returns?status=PENDING",
      }] : []),
      ...(organization?.status === "PENDING" || organization?.onboardingStatus === "PENDING" ? [{
        type: "info" as const,
        message: "Your account is pending approval",
        href: "/supplier/settings",
      }] : []),
    ],
    orderStatus: {
      pending: pendingOrders,
      processing: processingOrders,
      shipped: shippedOrders,
      delivered: deliveredOrders,
    },
    recentOrders,
    topProducts,
    revenueGrowth,
  };
}

export const dynamic = 'force-dynamic';

export default async function SupplierDashboardPage() {
  try {
    const payload = await requireSupplierSession("/supplier");
    
    // Get organization status to show appropriate messaging
    const organization = await prisma.organization.findUnique({
      where: { id: payload.organizationId },
      select: {
        status: true,
        onboardingStatus: true,
        name: true,
      },
    });

    const isPending = !payload.organizationApproved;
    let stats = null;
    
    if (!isPending && payload.organizationId) {
      try {
        stats = await getSupplierStats(payload.organizationId);
      } catch (statsError: any) {
        console.error('Error fetching supplier stats:', statsError);
        // Continue without stats if query fails
      }
    }

  return (
    <div className="space-y-8">
      <section>
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
          Supplier Dashboard
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-gray-900">
          Welcome back, {payload.name || "Supplier"}
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          {isPending 
            ? "Your account is pending admin approval. You can manage your profile while you wait."
            : "Monitor your catalog, orders, and revenue from a single view."}
        </p>
      </section>

      {/* Pending Approval Alert */}
      {isPending && organization && (
        <div className="rounded-lg border border-yellow-200 bg-yellow-50 px-4 py-3">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-yellow-600" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-semibold text-yellow-800">
                Account Pending Approval
              </h3>
              <p className="mt-1 text-sm text-yellow-700">
                Your supplier account for <strong>{organization.name}</strong> is awaiting admin approval. 
                Once approved, you&apos;ll be able to manage products, orders, and all supplier features. 
                In the meantime, you can update your profile information.
              </p>
              <p className="mt-2 text-xs text-yellow-600">
                Status: {organization.status} · Onboarding: {organization.onboardingStatus}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Alerts - Only show if approved */}
      {stats && stats.alerts.length > 0 && (
        <section className="space-y-2">
          {stats.alerts.map((alert, idx) => (
            <Link
              key={idx}
              href={alert.href}
              className={`flex items-center gap-3 rounded-lg border px-4 py-3 transition-colors ${
                alert.type === "warning"
                  ? "border-yellow-200 bg-yellow-50 text-yellow-800 hover:bg-yellow-100"
                  : "border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100"
              }`}
            >
              {alert.type === "warning" ? (
                <AlertCircle className="h-5 w-5 shrink-0" />
              ) : (
                <CheckCircle2 className="h-5 w-5 shrink-0" />
              )}
              <p className="text-sm font-medium">{alert.message}</p>
            </Link>
          ))}
        </section>
      )}

      {/* Stats Cards - Only show if approved */}
      {stats && (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className="group rounded-2xl border border-gray-200 bg-white px-5 py-6 shadow-sm transition-all hover:border-indigo-300 hover:shadow-md"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <Icon className="h-5 w-5 text-gray-400 group-hover:text-indigo-600" />
                    <p className="text-sm font-medium text-gray-500">{card.label}</p>
                  </div>
                  <p className="mt-3 text-3xl font-semibold text-gray-900">{card.value}</p>
                  <p className="mt-1 text-xs text-gray-500">{card.helper}</p>
                  {card.trend && (
                    <div className="mt-2 flex items-center gap-1 text-xs">
                      <TrendingUp className="h-3 w-3 text-green-600" />
                      <span className="text-green-600 font-medium">
                        {card.trend}% vs last month
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </Link>
          );
        })}
        </section>
      )}

      {/* Order Status Overview - Only show if approved */}
      {stats && (
        <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Order Status Overview</h2>
            <p className="text-sm text-gray-500">Current order fulfillment status</p>
          </div>
          <Link
            href="/supplier/orders"
            className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
          >
            View all orders →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-lg border border-gray-100 bg-gray-50 p-4">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="h-4 w-4 text-yellow-600" />
              <p className="text-xs font-medium text-gray-500">Pending</p>
            </div>
            <p className="text-2xl font-semibold text-gray-900">{stats.orderStatus.pending}</p>
          </div>
          <div className="rounded-lg border border-gray-100 bg-gray-50 p-4">
            <div className="flex items-center gap-2 mb-2">
              <Package className="h-4 w-4 text-blue-600" />
              <p className="text-xs font-medium text-gray-500">Processing</p>
            </div>
            <p className="text-2xl font-semibold text-gray-900">{stats.orderStatus.processing}</p>
          </div>
          <div className="rounded-lg border border-gray-100 bg-gray-50 p-4">
            <div className="flex items-center gap-2 mb-2">
              <ShoppingCart className="h-4 w-4 text-indigo-600" />
              <p className="text-xs font-medium text-gray-500">Shipped</p>
            </div>
            <p className="text-2xl font-semibold text-gray-900">{stats.orderStatus.shipped}</p>
          </div>
          <div className="rounded-lg border border-gray-100 bg-gray-50 p-4">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <p className="text-xs font-medium text-gray-500">Delivered</p>
            </div>
            <p className="text-2xl font-semibold text-gray-900">{stats.orderStatus.delivered}</p>
          </div>
        </div>
        </section>
      )}

      {/* Recent Orders & Top Products - Only show if approved */}
      {stats && (
        <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Recent Orders</h2>
              <p className="text-sm text-gray-500">Latest orders from customers</p>
            </div>
            <Link
              href="/supplier/orders"
              className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
            >
              View all →
            </Link>
          </div>
          <div className="space-y-4">
            {stats.recentOrders.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-8">
                No orders yet. Orders will appear here once customers start purchasing.
              </p>
            ) : (
              stats.recentOrders.map((order) => (
                <Link
                  key={order.id}
                  href={`/supplier/orders/${order.id}`}
                  className="block rounded-xl border border-gray-100 px-4 py-3 transition-colors hover:border-indigo-200 hover:bg-indigo-50"
                >
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-gray-900">
                        {order.orderNumber}
                      </p>
                      <p className="text-xs text-gray-500">
                        {order.user.name || order.user.email}
                      </p>
                      {order.items[0] && (
                        <p className="text-xs text-gray-400 mt-1">
                          {order.items[0].product.name}
                          {order.items.length > 1 && ` +${order.items.length - 1} more`}
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-gray-900">
                        ₹{Number(order.total).toFixed(2)}
                      </p>
                      <p className="text-xs text-gray-500">
                        {order.status} · {order.fulfillmentStatus}
                      </p>
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Top Products</h2>
              <p className="text-sm text-gray-500">Your best performing products</p>
            </div>
            <Link
              href="/supplier/products"
              className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
            >
              View all →
            </Link>
          </div>
          <div className="space-y-4">
            {stats.topProducts.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-8">
                No products yet. Add your first product to get started.
              </p>
            ) : (
              stats.topProducts.map((product) => (
                <Link
                  key={product.id}
                  href={`/supplier/products/${product.id}`}
                  className="flex items-center justify-between rounded-xl border border-gray-100 px-4 py-3 transition-colors hover:border-indigo-200 hover:bg-indigo-50"
                >
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-gray-900">{product.name}</p>
                    <p className="text-xs text-gray-500">
                      {product.category?.name || "Uncategorized"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-semibold text-gray-900">
                      {product._count.variants} variants
                    </p>
                    <p className="text-xs text-gray-500">
                      {product._count.orderItems} orders
                    </p>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
        </section>
      )}

      {/* Quick Actions - Only show if approved */}
      {stats && (
        <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Link
            href="/supplier/products/new"
            className="flex flex-col items-center justify-center rounded-lg border border-gray-200 bg-gray-50 px-4 py-6 text-center transition-colors hover:border-indigo-300 hover:bg-indigo-50"
          >
            <Package className="h-6 w-6 text-gray-400 mb-2" />
            <p className="text-sm font-medium text-gray-700">Add Product</p>
          </Link>
          <Link
            href="/supplier/orders?status=PENDING"
            className="flex flex-col items-center justify-center rounded-lg border border-gray-200 bg-gray-50 px-4 py-6 text-center transition-colors hover:border-indigo-300 hover:bg-indigo-50"
          >
            <ShoppingCart className="h-6 w-6 text-gray-400 mb-2" />
            <p className="text-sm font-medium text-gray-700">Process Orders</p>
          </Link>
          <Link
            href="/supplier/inventory"
            className="flex flex-col items-center justify-center rounded-lg border border-gray-200 bg-gray-50 px-4 py-6 text-center transition-colors hover:border-indigo-300 hover:bg-indigo-50"
          >
            <Package className="h-6 w-6 text-gray-400 mb-2" />
            <p className="text-sm font-medium text-gray-700">Manage Inventory</p>
          </Link>
          <Link
            href="/supplier/analytics"
            className="flex flex-col items-center justify-center rounded-lg border border-gray-200 bg-gray-50 px-4 py-6 text-center transition-colors hover:border-indigo-300 hover:bg-indigo-50"
          >
            <TrendingUp className="h-6 w-6 text-gray-400 mb-2" />
            <p className="text-sm font-medium text-gray-700">View Analytics</p>
          </Link>
        </div>
        </section>
      )}

      {/* Profile Management Link for Pending Suppliers */}
      {isPending && (
        <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Available Actions</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Link
              href="/supplier/profile"
              className="flex flex-col items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-6 text-center transition-colors hover:border-indigo-300 hover:bg-indigo-100"
            >
              <User className="h-6 w-6 text-indigo-600 mb-2" />
              <p className="text-sm font-medium text-indigo-900">Manage Profile</p>
              <p className="text-xs text-indigo-700 mt-1">Update your personal details</p>
            </Link>
            <Link
              href="/supplier/settings"
              className="flex flex-col items-center justify-center rounded-lg border border-gray-200 bg-gray-50 px-4 py-6 text-center transition-colors hover:border-gray-300 hover:bg-gray-100"
            >
              <Building2 className="h-6 w-6 text-gray-400 mb-2" />
              <p className="text-sm font-medium text-gray-700">View Settings</p>
              <p className="text-xs text-gray-600 mt-1">Check organization status</p>
            </Link>
          </div>
        </section>
      )}
    </div>
  );
  } catch (error: any) {
    console.error('Supplier dashboard error:', error);
    return (
      <div className="space-y-8">
        <section>
          <h1 className="text-3xl font-semibold text-gray-900">Supplier Dashboard</h1>
          <p className="mt-1 text-sm text-red-600">
            An error occurred loading the dashboard. Please try refreshing the page.
          </p>
          {process.env.NODE_ENV === 'development' && (
            <p className="mt-2 text-xs text-gray-500">{error.message}</p>
          )}
        </section>
      </div>
    );
  }
}
