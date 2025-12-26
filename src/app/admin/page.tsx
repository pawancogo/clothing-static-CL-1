import Link from "next/link";
import { prisma } from "@/lib/db/prisma";

export const revalidate = 0;

async function getAdminStats() {
  const now = new Date();
  const startOfToday = new Date(now.setHours(0, 0, 0, 0));
  const startOfWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    userCount,
    verifiedUsers,
    orgCount,
    pendingSuppliers,
    roleCount,
    categoryCount,
    productCount,
    orderCount,
    todayOrders,
    weekOrders,
    monthOrders,
    totalRevenue,
    todayRevenue,
    weekRevenue,
    monthRevenue,
    pendingProducts,
    pendingReturns,
    pendingTickets,
    pendingPayouts,
    lowStockProducts,
    reviewStats,
    pendingReviews,
  ] = await Promise.all([
    prisma.user.count({ where: { deletedAt: null } }),
    prisma.user.count({ where: { emailVerified: { not: null }, deletedAt: null } }),
    prisma.organization.count(),
    prisma.organization.count({ where: { onboardingStatus: "PENDING" } }),
    prisma.role.count(),
    prisma.category.count(),
    prisma.product.count({ where: { deletedAt: null } }).catch(() => 0),
    prisma.order.count().catch(() => 0),
    prisma.order.count({ where: { createdAt: { gte: startOfToday } } }).catch(() => 0),
    prisma.order.count({ where: { createdAt: { gte: startOfWeek } } }).catch(() => 0),
    prisma.order.count({ where: { createdAt: { gte: startOfMonth } } }).catch(() => 0),
    prisma.order.aggregate({
      where: { paymentStatus: 'PAID' },
      _sum: { total: true },
    }).catch(() => ({ _sum: { total: null } })),
    prisma.order.aggregate({
      where: { paymentStatus: 'PAID', createdAt: { gte: startOfToday } },
      _sum: { total: true },
    }).catch(() => ({ _sum: { total: null } })),
    prisma.order.aggregate({
      where: { paymentStatus: 'PAID', createdAt: { gte: startOfWeek } },
      _sum: { total: true },
    }).catch(() => ({ _sum: { total: null } })),
    prisma.order.aggregate({
      where: { paymentStatus: 'PAID', createdAt: { gte: startOfMonth } },
      _sum: { total: true },
    }).catch(() => ({ _sum: { total: null } })),
    prisma.product.count({ where: { status: 'PENDING_APPROVAL', deletedAt: null } }).catch(() => 0),
    prisma.return.count({ where: { status: 'PENDING' } }).catch(() => 0),
    prisma.supportTicket.count({ where: { status: { in: ['OPEN', 'IN_PROGRESS'] } } }).catch(() => 0),
    prisma.supplierPayout.count({ where: { status: 'PENDING' } }).catch(() => 0),
    prisma.productVariant.count({
      where: {
        stockQuantity: { lte: 10 },
        isActive: true,
        product: { deletedAt: null, isActive: true },
      },
    }).catch(() => 0),
    // Review statistics
    prisma.$queryRaw<Array<{ status: string; count: bigint }>>`
      SELECT status, COUNT(*) as count
      FROM reviews
      GROUP BY status
    `.catch(() => []),
    prisma.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(*) as count
      FROM reviews
      WHERE status = 'pending'
    `.catch(() => [{ count: BigInt(0) }]),
  ]);

  return {
    users: {
      total: userCount,
      verified: verifiedUsers,
      unverified: userCount - verifiedUsers,
    },
    organizations: {
      total: orgCount,
      pending: pendingSuppliers,
      active: orgCount - pendingSuppliers,
    },
    counts: {
      roles: roleCount,
      categories: categoryCount,
      products: productCount,
      orders: orderCount,
    },
    orders: {
      total: orderCount,
      today: todayOrders,
      week: weekOrders,
      month: monthOrders,
    },
    revenue: {
      total: Number(totalRevenue._sum.total || 0),
      today: Number(todayRevenue._sum.total || 0),
      week: Number(weekRevenue._sum.total || 0),
      month: Number(monthRevenue._sum.total || 0),
    },
    alerts: {
      pendingProducts,
      pendingReturns,
      pendingTickets,
      pendingPayouts,
      lowStockProducts,
      pendingReviews: Number(pendingReviews[0]?.count || 0),
    },
    reviews: {
      total: reviewStats.reduce((sum, s) => sum + Number(s.count), 0),
      pending: Number(reviewStats.find(s => s.status === 'pending')?.count || 0),
      approved: Number(reviewStats.find(s => s.status === 'approved')?.count || 0),
      rejected: Number(reviewStats.find(s => s.status === 'rejected')?.count || 0),
      flagged: Number(reviewStats.find(s => s.status === 'flagged')?.count || 0),
    },
  };
}

export default async function AdminDashboardPage() {
  const stats = await getAdminStats();

  const cards = [
    {
      label: "Total Users",
      value: stats.users.total,
      helper: `${stats.users.verified} verified`,
    },
    {
      label: "Organizations",
      value: stats.organizations.total,
      helper: `${stats.organizations.pending} pending approval`,
    },
    {
      label: "Catalog Items",
      value: stats.counts.products,
      helper: `${stats.counts.categories} categories`,
    },
    {
      label: "Orders",
      value: stats.counts.orders,
      helper: "Platform wide",
    },
  ];

  const priorityQueue = [
    {
      label: "Pending suppliers",
      count: stats.organizations.pending,
      action: "Review onboarding dossiers",
    },
    {
      label: "Pending reviews",
      count: stats.reviews.pending,
      action: "Moderate customer reviews",
      href: "/admin/reviews?status=pending",
    },
    {
      label: "Unverified users",
      count: stats.users.unverified,
      action: "Nudge or archive accounts",
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
          Overview
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-gray-900">
          Platform health at a glance
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Manage suppliers, users, catalog, and operations from a single console.
        </p>
      </div>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-gray-200 bg-white px-5 py-6 shadow-sm"
          >
            <p className="text-sm font-medium text-gray-500">
              {card.label}
            </p>
            <p className="mt-3 text-3xl font-semibold text-gray-900">
              {card.value}
            </p>
            <p className="mt-1 text-xs uppercase tracking-wide text-gray-400">
              {card.helper}
            </p>
          </div>
        ))}
      </section>

      {/* Revenue & Orders Metrics */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-gray-200 bg-white px-5 py-6 shadow-sm">
          <p className="text-sm font-medium text-gray-500">Total Revenue</p>
          <p className="mt-3 text-3xl font-semibold text-gray-900">
            ₹{stats.revenue.total.toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            ₹{stats.revenue.month.toLocaleString('en-IN')} this month
          </p>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white px-5 py-6 shadow-sm">
          <p className="text-sm font-medium text-gray-500">Orders Today</p>
          <p className="mt-3 text-3xl font-semibold text-gray-900">
            {stats.orders.today}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            {stats.orders.week} this week
          </p>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white px-5 py-6 shadow-sm">
          <p className="text-sm font-medium text-gray-500">Pending Actions</p>
          <p className="mt-3 text-3xl font-semibold text-orange-600">
            {stats.alerts.pendingProducts + stats.alerts.pendingReturns + stats.alerts.pendingTickets + stats.alerts.pendingReviews}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Products, Returns, Tickets, Reviews
          </p>
        </div>
        <Link
          href="/admin/reviews"
          className="rounded-2xl border border-gray-200 bg-white px-5 py-6 shadow-sm transition hover:border-indigo-200 hover:shadow-md"
        >
          <p className="text-sm font-medium text-gray-500">Customer Reviews</p>
          <p className="mt-3 text-3xl font-semibold text-gray-900">
            {stats.reviews.total}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            {stats.reviews.approved} approved, {stats.reviews.pending} pending
          </p>
        </Link>
        <div className="rounded-2xl border border-gray-200 bg-white px-5 py-6 shadow-sm">
          <p className="text-sm font-medium text-gray-500">Low Stock Alert</p>
          <p className="mt-3 text-3xl font-semibold text-red-600">
            {stats.alerts.lowStockProducts}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Products need restocking
          </p>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm lg:col-span-2">
          <h2 className="text-lg font-semibold text-gray-900">
            Priority queue
          </h2>
          <p className="text-sm text-gray-500">
            Focus on the items that unblock suppliers and customers.
          </p>
          <div className="mt-6 space-y-4">
            {priorityQueue.map((item) => {
              const content = (
                <div className="flex items-center justify-between rounded-xl border border-gray-100 px-4 py-3">
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {item.label}
                    </p>
                    <p className="text-xs text-gray-500">
                      {item.action}
                    </p>
                  </div>
                  <span className="text-xl font-semibold text-indigo-600">
                    {item.count}
                  </span>
                </div>
              );

              return item.href ? (
                <Link key={item.label} href={item.href} className="block transition hover:opacity-80">
                  {content}
                </Link>
              ) : (
                <div key={item.label}>{content}</div>
              );
            })}
            {priorityQueue.every((item) => item.count === 0) && (
              <p className="rounded-xl border border-dashed border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
                All critical queues are clear. 🎉
              </p>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900">
            Quick actions
          </h2>
          <p className="text-sm text-gray-500">
            Common workflows to keep the marketplace humming.
          </p>
          <div className="mt-6 space-y-4">
            <ActionLink label="Invite supplier" href="/admin/suppliers/invite" />
            <ActionLink label="Approve products" href="/admin/products?status=PENDING_APPROVAL" />
            <ActionLink label="Moderate reviews" href="/admin/reviews?status=pending" />
            <ActionLink label="Review support tickets" href="/admin/support?status=OPEN" />
            <ActionLink label="View analytics" href="/admin/analytics" />
            <ActionLink label="Check notifications" href="/admin/notifications" />
            <ActionLink label="Configure roles" href="/admin/roles" />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900">
          Data snapshots
        </h2>
        <p className="text-sm text-gray-500">
          Key entities to keep an eye on this week.
        </p>
        <dl className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Snapshot label="Roles" value={stats.counts.roles} description="RBAC blueprints live" />
          <Snapshot label="Categories" value={stats.counts.categories} description="Active taxonomy" />
          <Snapshot label="Products" value={stats.counts.products} description="Visible SKUs" />
          <Snapshot label="Orders" value={stats.counts.orders} description="Lifecycle in flight" />
        </dl>
      </section>
    </div>
  );
}

function ActionLink({ label, href }: { label: string; href: string }) {
  return (
    <Link
      href={href}
      className="flex items-center justify-between rounded-xl border border-gray-100 px-4 py-3 text-sm font-medium text-gray-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
    >
      <span>{label}</span>
      <span aria-hidden="true">→</span>
    </Link>
  );
}

function Snapshot({
  label,
  value,
  description,
}: {
  label: string;
  value: number;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-5">
      <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">
        {label}
      </dt>
      <dd className="mt-2 text-2xl font-semibold text-gray-900">
        {value}
      </dd>
      <p className="mt-1 text-xs text-gray-500">{description}</p>
    </div>
  );
}


