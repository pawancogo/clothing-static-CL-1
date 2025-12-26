import { prisma } from "@/lib/db/prisma";
import { requireSupplierSession } from "@/lib/auth/supplier-session";
import Link from "next/link";
import { 
  ArrowLeft, 
  Package, 
  Truck, 
  CheckCircle2, 
  Clock,
  XCircle,
  MapPin,
  CreditCard,
  User,
  Phone,
  Mail
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge/index";
import { OrderFulfillmentActions } from "@/components/supplier/OrderFulfillmentActions";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const payload = await requireSupplierSession("/supplier/orders");
  const { id } = await params;

  const order = await prisma.order.findFirst({
    where: {
      id,
      organizationId: payload.organizationId,
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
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
    return (
      <div className="space-y-8">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
          <p className="text-sm font-medium text-red-800">Order not found</p>
        </div>
        <Link href="/supplier/orders">
          <Button variant="outline">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Orders
          </Button>
        </Link>
      </div>
    );
  }

  const getStatusBadge = (status: string, type: 'order' | 'payment' | 'fulfillment') => {
    const variants: Record<string, { className: string; icon: any }> = {
      DELIVERED: { className: "bg-green-100 text-green-800", icon: CheckCircle2 },
      SHIPPED: { className: "bg-blue-100 text-blue-800", icon: Truck },
      PROCESSING: { className: "bg-yellow-100 text-yellow-800", icon: Package },
      PENDING: { className: "bg-gray-100 text-gray-800", icon: Clock },
      CANCELLED: { className: "bg-red-100 text-red-800", icon: XCircle },
      PAID: { className: "bg-green-100 text-green-800", icon: CheckCircle2 },
      FAILED: { className: "bg-red-100 text-red-800", icon: XCircle },
      REFUNDED: { className: "bg-orange-100 text-orange-800", icon: XCircle },
    };

    const variant = variants[status] || variants.PENDING;
    const Icon = variant.icon;

    return (
      <Badge className={variant.className}>
        <Icon className="mr-1 h-3 w-3" />
        {status.replace(/_/g, ' ')}
      </Badge>
    );
  };

  const canFulfill = ['PENDING', 'PROCESSING'].includes(order.fulfillmentStatus);
  const canShip = order.fulfillmentStatus === 'PROCESSING';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/supplier/orders">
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
              Placed on {new Date(order.createdAt).toLocaleString()}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {getStatusBadge(order.status, 'order')}
          {getStatusBadge(order.paymentStatus, 'payment')}
          {getStatusBadge(order.fulfillmentStatus, 'fulfillment')}
        </div>
      </div>

      {/* Fulfillment Actions */}
      {canFulfill && (
        <OrderFulfillmentActions orderId={order.id} currentStatus={order.fulfillmentStatus} />
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Order Items */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Order Items</h2>
            <div className="space-y-4">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start gap-4 rounded-lg border border-gray-100 p-4"
                >
                  {item.product.images[0] && (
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
                      href={`/supplier/products/${item.product.id}`}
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
          {order.deliveryLogs.length > 0 && (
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
                          {new Date(log.createdAt).toLocaleString()}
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
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Customer</h2>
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
            </div>
          </div>

          {/* Shipping Address */}
          {order.shippingAddress && (
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Shipping Address</h2>
              <div className="space-y-2 text-sm text-gray-700">
                <div className="flex items-start gap-2">
                  <MapPin className="h-4 w-4 text-gray-400 mt-0.5 shrink-0" />
                  <div>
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
              </div>
            </div>
          )}

          {/* Payment Information */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Payment</h2>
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
              {Number(order.discount) > 0 && (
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
            {order.payments.length > 0 && (
              <div className="mt-4 pt-4 border-t border-gray-200">
                <p className="text-xs font-medium text-gray-500 mb-2">Payment History</p>
                <div className="space-y-2">
                  {order.payments.map((payment) => (
                    <div key={payment.id} className="flex items-center justify-between text-xs">
                      <span className="text-gray-600">{payment.method}</span>
                      <span className="text-gray-900">₹{Number(payment.amount).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Order Timeline */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Timeline</h2>
            <dl className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-gray-500">Created</dt>
                <dd className="text-gray-900">{new Date(order.createdAt).toLocaleString()}</dd>
              </div>
              {order.shippedAt && (
                <div className="flex items-center justify-between">
                  <dt className="text-gray-500">Shipped</dt>
                  <dd className="text-gray-900">{new Date(order.shippedAt).toLocaleString()}</dd>
                </div>
              )}
              {order.deliveredAt && (
                <div className="flex items-center justify-between">
                  <dt className="text-gray-500">Delivered</dt>
                  <dd className="text-gray-900">{new Date(order.deliveredAt).toLocaleString()}</dd>
                </div>
              )}
              {order.cancelledAt && (
                <div className="flex items-center justify-between">
                  <dt className="text-gray-500">Cancelled</dt>
                  <dd className="text-gray-900">{new Date(order.cancelledAt).toLocaleString()}</dd>
                </div>
              )}
              <div className="flex items-center justify-between">
                <dt className="text-gray-500">Last Updated</dt>
                <dd className="text-gray-900">{new Date(order.updatedAt).toLocaleString()}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}

