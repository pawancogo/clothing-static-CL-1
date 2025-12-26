import { prisma } from "@/lib/db/prisma";
import { requireSupplierSession } from "@/lib/auth/supplier-session";
import { FileText, Download, Calendar, TrendingUp } from "lucide-react";
import Link from "next/link";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

async function getReports(organizationId: string) {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfYear = new Date(now.getFullYear(), 0, 1);

  const [
    monthlyOrders,
    yearlyOrders,
    monthlyRevenue,
    yearlyRevenue,
    topProducts,
    orderStatusBreakdown,
  ] = await Promise.all([
    prisma.order.findMany({
      where: {
        organizationId,
        createdAt: { gte: startOfMonth },
      },
      include: {
        items: {
          include: {
            product: true,
            variant: true,
          },
        },
      },
    }),
    prisma.order.findMany({
      where: {
        organizationId,
        createdAt: { gte: startOfYear },
      },
      include: {
        items: {
          include: {
            product: true,
            variant: true,
          },
        },
      },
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
        createdAt: { gte: startOfYear },
      },
      _sum: { total: true },
      _count: true,
    }),
    prisma.product.findMany({
      where: { organizationId },
      include: {
        _count: {
          select: {
            orderItems: true,
          },
        },
        orderItems: {
          include: {
            order: true,
          },
          take: 1,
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
    }),
  ]);

  return {
    monthly: {
      orders: monthlyOrders,
      revenue: Number(monthlyRevenue._sum.total || 0),
      orderCount: monthlyRevenue._count,
    },
    yearly: {
      orders: yearlyOrders,
      revenue: Number(yearlyRevenue._sum.total || 0),
      orderCount: yearlyRevenue._count,
    },
    topProducts,
    orderStatusBreakdown,
  };
}

export default async function SupplierReportsPage() {
  const payload = await requireSupplierSession("/supplier/reports");
  const reports = await getReports(payload.organizationId!);

  return (
    <div className="space-y-8">
      <section>
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
          Reports & Analytics
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-gray-900">Reports</h1>
        <p className="mt-1 text-sm text-gray-600">
          Generate and download detailed reports for your business
        </p>
      </section>

      {/* Report Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <FileText className="h-8 w-8 text-indigo-600" />
            <Calendar className="h-5 w-5 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Monthly Sales Report</h3>
          <p className="text-sm text-gray-500 mb-4">
            {reports.monthly.orderCount} orders · ₹{reports.monthly.revenue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </p>
          <button className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 flex items-center justify-center gap-2">
            <Download className="h-4 w-4" />
            Download Report
          </button>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <TrendingUp className="h-8 w-8 text-indigo-600" />
            <Calendar className="h-5 w-5 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Yearly Sales Report</h3>
          <p className="text-sm text-gray-500 mb-4">
            {reports.yearly.orderCount} orders · ₹{reports.yearly.revenue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </p>
          <button className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 flex items-center justify-center gap-2">
            <Download className="h-4 w-4" />
            Download Report
          </button>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <FileText className="h-8 w-8 text-indigo-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Product Performance</h3>
          <p className="text-sm text-gray-500 mb-4">
            Top {reports.topProducts.length} products by sales
          </p>
          <button className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 flex items-center justify-center gap-2">
            <Download className="h-4 w-4" />
            Download Report
          </button>
        </div>
      </section>

      {/* Order Status Breakdown */}
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">Order Status Breakdown</h2>
        <div className="space-y-4">
          {reports.orderStatusBreakdown.map((status) => (
            <div key={status.status} className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">
                {status.status.replace(/_/g, ' ')}
              </span>
              <span className="text-sm font-semibold text-gray-900">
                {status._count} orders
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Top Products */}
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">Top Products Report</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Product
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Orders
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {reports.topProducts.map((product) => (
                <tr key={product.id}>
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">
                    {product.name}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {product._count.orderItems}
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${
                      product.status === "APPROVED"
                        ? "bg-green-100 text-green-800"
                        : product.status === "PENDING_APPROVAL"
                        ? "bg-yellow-100 text-yellow-800"
                        : "bg-gray-100 text-gray-800"
                    }`}>
                      {product.status.replace(/_/g, ' ')}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

