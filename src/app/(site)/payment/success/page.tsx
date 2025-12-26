import { requireCustomerSession } from '@/lib/auth/customer-session';
import { prisma } from '@/lib/db/prisma';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle, Package, ArrowRight } from 'lucide-react';
import { Breadcrumbs } from '@/components/breadcrumbs';

interface PageProps {
  searchParams: Promise<{ orderId?: string; paymentId?: string }>;
}

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function PaymentSuccessPage({ searchParams }: PageProps) {
  const payload = await requireCustomerSession('/payment/success');
  
  const params = await searchParams;
  const { orderId, paymentId } = params;

  if (!orderId) {
    redirect('/customer/orders');
  }

  // Fetch order details
  const order = await prisma.order.findFirst({
    where: {
      id: orderId,
      userId: payload.userId,
    },
    include: {
      organization: {
        select: {
          name: true,
        },
      },
      items: {
        include: {
          product: {
            select: {
              name: true,
              images: {
                take: 1,
                select: {
                  url: true,
                },
              },
            },
          },
          variant: {
            select: {
              name: true,
            },
          },
        },
        take: 3,
      },
      payments: {
        where: paymentId ? { id: paymentId } : undefined,
        take: 1,
      },
    },
  });

  if (!order) {
    redirect('/customer/orders');
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Home', href: '/' },
          { label: 'Payment Success' },
        ]}
      />

      <div className="bg-white rounded-lg border border-gray-200 p-8 text-center">
        <div className="flex justify-center mb-4">
          <div className="h-16 w-16 rounded-full bg-green-100 flex items-center justify-center">
            <CheckCircle className="h-8 w-8 text-green-600" />
          </div>
        </div>

        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Payment Successful!
        </h1>
        <p className="text-gray-600 mb-6">
          Your order has been confirmed and payment has been received.
        </p>

        <div className="bg-gray-50 rounded-lg p-6 mb-6 text-left">
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-600">Order Number:</span>
              <span className="font-semibold text-gray-900">{order.orderNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Amount Paid:</span>
              <span className="font-semibold text-gray-900">
                ₹{parseFloat(order.total.toString()).toLocaleString('en-IN', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </span>
            </div>
            {order.payments[0]?.transactionId && (
              <div className="flex justify-between">
                <span className="text-gray-600">Transaction ID:</span>
                <span className="font-mono text-sm text-gray-700">
                  {order.payments[0].transactionId.slice(0, 20)}...
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-gray-600">Payment Status:</span>
              <span className="font-semibold text-green-600">Paid</span>
            </div>
          </div>
        </div>

        {order.items.length > 0 && (
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 text-left">
              Order Items
            </h2>
            <div className="space-y-3">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg"
                >
                  {item.product.images[0] && (
                    <img
                      src={item.product.images[0].url}
                      alt={item.product.name}
                      className="h-16 w-16 rounded-lg object-cover"
                    />
                  )}
                  <div className="flex-1 text-left">
                    <p className="font-medium text-gray-900">{item.product.name}</p>
                    <p className="text-sm text-gray-600">
                      {item.variant?.name || 'N/A'} × {item.quantity}
                    </p>
                  </div>
                  <p className="font-semibold text-gray-900">
                    ₹{parseFloat(item.total.toString()).toLocaleString('en-IN')}
                  </p>
                </div>
              ))}
              {order.items.length === 3 && (
                <p className="text-sm text-gray-500 text-center">
                  + More items in your order
                </p>
              )}
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href={`/customer/orders/${order.id}`}
            className="inline-flex items-center justify-center px-6 py-3 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors"
          >
            <Package className="h-4 w-4 mr-2" />
            View Order Details
          </Link>
          <Link
            href="/customer/orders"
            className="inline-flex items-center justify-center px-6 py-3 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            View All Orders
            <ArrowRight className="h-4 w-4 ml-2" />
          </Link>
        </div>

        <p className="mt-6 text-sm text-gray-500">
          A confirmation email has been sent to your registered email address.
        </p>
      </div>
    </div>
  );
}

