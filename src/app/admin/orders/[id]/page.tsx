import { prisma } from "@/lib/db/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Package, User, Mail, Phone, MapPin, Truck, CreditCard, Calendar, Building2 } from "lucide-react";
import { Badge } from "@/components/ui/badge/index";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
        },
      },
      organization: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
      items: {
        include: {
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              images: {
                take: 1,
              },
            },
          },
          variant: {
            select: {
              id: true,
              name: true,
              sku: true,
            },
          },
        },
      },
      shippingAddress: true,
      payments: {
        orderBy: { createdAt: 'desc' },
      },
      deliveryLogs: {
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!order) {
    notFound();
  }

  const formatDateTime = (date: Date) => {
    return new Intl.DateTimeFormat("en", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "numeric",
    }).format(date);
  };

  const getStatusBadge = (status: string, type: 'order' | 'payment' | 'fulfillment') => {
    const variants: Record<string, { className: string }> = {
      // Order status
      PENDING: { className: "bg-yellow-100 text-yellow-800" },
      CONFIRMED: { className: "bg-blue-100 text-blue-800" },
      PROCESSING: { className: "bg-indigo-100 text-indigo-800" },
      SHIPPED: { className: "bg-purple-100 text-purple-800" },
      DELIVERED: { className: "bg-green-100 text-green-800" },
      CANCELLED: { className: "bg-red-100 text-red-800" },
      REFUNDED: { className: "bg-gray-100 text-gray-800" },
      // Payment status
      PAID: { className: "bg-green-100 text-green-800" },
      FAILED: { className: "bg-red-100 text-red-800" },
    };

    const variant = variants[status] || { className: "bg-gray-100 text-gray-800" };
    return (
      <Badge className={variant.className}>
        {status.replace(/_/g, ' ')}
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/orders">
            <Button variant="outline" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
          </Link>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
              Order Details
            </p>
            <h1 className="mt-2 text-3xl font-semibold text-gray-900">
              {order.orderNumber}
            </h1>
            <p className="mt-1 text-sm text-gray-600">
              Placed on {formatDateTime(order.createdAt)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {getStatusBadge(order.status, 'order')}
          {getStatusBadge(order.paymentStatus, 'payment')}
          {getStatusBadge(order.fulfillmentStatus, 'fulfillment')}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Order Items */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Package className="h-4 w-4" />
              Order Items
            </h2>
            <div className="space-y-4">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start gap-4 rounded-lg border border-gray-100 p-4"
                >
                  {item.product.images && item.product.images[0] && (
                    <div className="relative h-20 w-20 flex-shrink-0 rounded-lg border border-gray-200 overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.product.images[0].url}
                        alt={item.product.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                  <div className="flex-1">
                    <Link
                      href={`/admin/products/${item.product.id}`}
                      className="text-sm font-semibold text-indigo-600 hover:text-indigo-900"
                    >
                      {item.product.name}
                    </Link>
                    {item.variant && (
                      <p className="text-xs text-gray-500 mt-1">
                        Variant: {item.variant.name || item.variant.sku}
                      </p>
                    )}
                    <div className="mt-2 flex items-center gap-4 text-xs text-gray-500">
                      <span>Quantity: {item.quantity}</span>
                      <span>Price: ₹{Number(item.price).toFixed(2)}</span>
                      <span className="font-semibold text-gray-900">
                        Total: ₹{(Number(item.price) * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Delivery Logs */}
          {order.deliveryLogs && order.deliveryLogs.length > 0 && (
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Delivery Tracking</h2>
              <div className="space-y-3">
                {order.deliveryLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-start gap-3 rounded-lg border border-gray-100 p-3"
                  >
                    <Truck className="h-5 w-5 text-indigo-600 mt-0.5 shrink-0" />
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-gray-900">{log.status}</p>
                        <p className="text-xs text-gray-500">
                          {formatDateTime(log.createdAt)}
                        </p>
                      </div>
                      {log.trackingNumber && (
                        <p className="text-xs text-gray-500 mt-1">
                          Tracking: {log.trackingNumber}
                        </p>
                      )}
                      {log.location && (
                        <p className="text-xs text-gray-500 mt-1">
                          Location: {log.location}
                        </p>
                      )}
                      {log.notes && (
                        <p className="text-xs text-gray-500 mt-1">{log.notes}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Order Notes */}
          {order.notes && (
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Order Notes</h2>
              <p className="text-sm text-gray-700 whitespace-pre-wrap">{order.notes}</p>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Customer Information */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <User className="h-4 w-4" />
              Customer
            </h2>
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-gray-400" />
                <span className="text-sm text-gray-900">
                  {order.user.name || 'N/A'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-gray-400" />
                <span className="text-sm text-gray-900">{order.user.email}</span>
              </div>
              {order.user.phone && (
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-gray-400" />
                  <span className="text-sm text-gray-900">{order.user.phone}</span>
                </div>
              )}
              <Link
                href={`/admin/users/${order.user.id}`}
                className="inline-flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-700"
              >
                View User Profile →
              </Link>
            </div>
          </div>

          {/* Supplier Information */}
          {order.organization && (
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Building2 className="h-4 w-4" />
                Supplier
              </h2>
              <div className="space-y-2">
                <p className="text-sm font-medium text-gray-900">{order.organization.name}</p>
                <p className="text-sm text-gray-500">{order.organization.slug}</p>
                <Link
                  href={`/admin/organizations/${order.organization.id}`}
                  className="inline-flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                >
                  View Organization →
                </Link>
              </div>
            </div>
          )}

          {/* Shipping Address */}
          {order.shippingAddress && (
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                Shipping Address
              </h2>
              <div className="space-y-2 text-sm text-gray-700">
                <p className="font-medium">{order.shippingAddress.name}</p>
                <p>{order.shippingAddress.addressLine1}</p>
                {order.shippingAddress.addressLine2 && (
                  <p>{order.shippingAddress.addressLine2}</p>
                )}
                <p>
                  {order.shippingAddress.city}, {order.shippingAddress.state} - {order.shippingAddress.pincode}
                </p>
                <p>{order.shippingAddress.country}</p>
                {order.shippingAddress.phone && (
                  <p className="mt-1">Phone: {order.shippingAddress.phone}</p>
                )}
              </div>
            </div>
          )}

          {/* Payment Information */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <CreditCard className="h-4 w-4" />
              Payment
            </h2>
            <dl className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-gray-500">Subtotal</dt>
                <dd className="text-gray-900">₹{Number(order.subtotal).toFixed(2)}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-gray-500">Tax</dt>
                <dd className="text-gray-900">₹{Number(order.tax).toFixed(2)}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-gray-500">Shipping</dt>
                <dd className="text-gray-900">₹{Number(order.shipping).toFixed(2)}</dd>
              </div>
              {Number(order.discount || 0) > 0 && (
                <div className="flex items-center justify-between">
                  <dt className="text-gray-500">Discount</dt>
                  <dd className="text-green-600">-₹{Number(order.discount).toFixed(2)}</dd>
                </div>
              )}
              <div className="flex items-center justify-between border-t border-gray-200 pt-2">
                <dt className="font-semibold text-gray-900">Total</dt>
                <dd className="font-semibold text-gray-900">₹{Number(order.total).toFixed(2)}</dd>
              </div>
            </dl>
            {order.payments && order.payments.length > 0 && (
              <div className="mt-4 pt-4 border-t border-gray-200">
                <p className="text-xs font-medium text-gray-500 mb-2">Payment History</p>
                <div className="space-y-2">
                  {order.payments.map((payment) => (
                    <Link
                      key={payment.id}
                      href={`/admin/payments/${payment.id}`}
                      className="flex items-center justify-between text-xs hover:text-indigo-600"
                    >
                      <span className="text-gray-600">{payment.method}</span>
                      <span className="text-gray-900">₹{Number(payment.amount).toFixed(2)}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Order Timeline */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Timeline
            </h2>
            <dl className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-gray-500">Created</dt>
                <dd className="text-gray-900">{formatDateTime(order.createdAt)}</dd>
              </div>
              {order.shippedAt && (
                <div className="flex items-center justify-between">
                  <dt className="text-gray-500">Shipped</dt>
                  <dd className="text-gray-900">{formatDateTime(order.shippedAt)}</dd>
                </div>
              )}
              {order.deliveredAt && (
                <div className="flex items-center justify-between">
                  <dt className="text-gray-500">Delivered</dt>
                  <dd className="text-gray-900">{formatDateTime(order.deliveredAt)}</dd>
                </div>
              )}
              {order.cancelledAt && (
                <div className="flex items-center justify-between">
                  <dt className="text-gray-500">Cancelled</dt>
                  <dd className="text-gray-900">{formatDateTime(order.cancelledAt)}</dd>
                </div>
              )}
              <div className="flex items-center justify-between">
                <dt className="text-gray-500">Last Updated</dt>
                <dd className="text-gray-900">{formatDateTime(order.updatedAt)}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}

