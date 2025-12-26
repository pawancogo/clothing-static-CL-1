import { prisma } from "@/lib/db/prisma";
import { requireSupplierSession } from "@/lib/auth/supplier-session";
import Link from "next/link";
import { Truck, Plus, Edit } from "lucide-react";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function SupplierShippingPage() {
  const payload = await requireSupplierSession("/supplier/shipping");

  const [deliveryCharges, orders] = await Promise.all([
    prisma.deliveryCharge.findMany({
      where: {
        organizationId: payload.organizationId,
      },
      orderBy: { minOrderValue: "asc" },
    }),
    prisma.order.findMany({
      where: {
        organizationId: payload.organizationId,
        fulfillmentStatus: { in: ["SHIPPED", "DELIVERED"] },
      },
      include: {
        deliveryLogs: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
        shippingAddress: true,
      },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  return (
    <div className="space-y-8">
      <section>
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
          Shipping Management
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-gray-900">Shipping & Delivery</h1>
        <p className="mt-1 text-sm text-gray-600">
          Manage delivery charges and track shipped orders
        </p>
      </section>

      {/* Delivery Charges */}
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Delivery Charges</h2>
            <p className="text-sm text-gray-500">Configure shipping rates based on order value</p>
          </div>
          <Link
            href="/supplier/shipping/charges/new"
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Add Delivery Charge
          </Link>
        </div>
        <div className="space-y-4">
          {deliveryCharges.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-8">
              No delivery charges configured. Add your first delivery charge rule.
            </p>
          ) : (
            deliveryCharges.map((charge) => (
              <div
                key={charge.id}
                className="flex items-center justify-between rounded-lg border border-gray-100 px-4 py-3"
              >
                <div>
                  <p className="text-sm font-semibold text-gray-900">
                    ₹{Number(charge.minOrderValue).toFixed(2)}
                    {charge.maxOrderValue
                      ? ` - ₹${Number(charge.maxOrderValue).toFixed(2)}`
                      : " and above"}
                  </p>
                  <p className="text-xs text-gray-500">Order value range</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-gray-900">
                    ₹{Number(charge.charge).toFixed(2)}
                  </p>
                  <p className="text-xs text-gray-500">
                    {charge.isActive ? "Active" : "Inactive"}
                  </p>
                </div>
                <Link
                  href={`/supplier/shipping/charges/${charge.id}/edit`}
                  className="ml-4 text-indigo-600 hover:text-indigo-900"
                >
                  <Edit className="h-4 w-4" />
                </Link>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Recent Shipments */}
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Recent Shipments</h2>
            <p className="text-sm text-gray-500">Track orders that have been shipped</p>
          </div>
          <Link
            href="/supplier/orders?status=SHIPPED"
            className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
          >
            View all →
          </Link>
        </div>
        <div className="space-y-4">
          {orders.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-8">
              No shipped orders yet.
            </p>
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                className="rounded-lg border border-gray-100 px-4 py-3"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Truck className="h-4 w-4 text-indigo-600" />
                      <Link
                        href={`/supplier/orders/${order.id}`}
                        className="text-sm font-semibold text-indigo-600 hover:text-indigo-900"
                      >
                        {order.orderNumber}
                      </Link>
                    </div>
                    {order.shippingAddress && (
                      <p className="text-xs text-gray-500">
                        {order.shippingAddress.city}, {order.shippingAddress.state} - {order.shippingAddress.pincode}
                      </p>
                    )}
                    {order.deliveryLogs[0] && (
                      <p className="text-xs text-gray-500 mt-1">
                        Status: {order.deliveryLogs[0].status}
                        {order.deliveryLogs[0].trackingNumber && (
                          <span className="ml-2">Tracking: {order.deliveryLogs[0].trackingNumber}</span>
                        )}
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-gray-900">
                      ₹{Number(order.total).toFixed(2)}
                    </p>
                    <p className="text-xs text-gray-500">{order.fulfillmentStatus}</p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

