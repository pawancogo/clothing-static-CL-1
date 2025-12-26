import { requireCustomerSession } from '@/lib/auth/customer-session';
import { prisma } from '@/lib/db/prisma';
import Link from 'next/link';

interface PageProps {
  params: Promise<{ orderId: string }>;
}

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function InvoicePage({ params }: PageProps) {
  const payload = await requireCustomerSession();

  const { orderId } = await params;

  const order = await prisma.order.findFirst({
    where: { id: orderId, userId: payload.userId },
    include: {
      items: {
        include: {
          product: true,
          variant: true,
        },
      },
      shippingAddress: true,
      organization: true,
    },
  });

  if (!order) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
          Invoice not available
        </h1>
        <p className="text-sm sm:text-base text-gray-600">
          We couldn&apos;t generate an invoice for this order. It may not exist in your account or the link could be incorrect.
        </p>
        <Link
          href="/customer/orders"
          className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-lg hover:bg-purple-700"
        >
          Back to My Orders
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto bg-white p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Invoice</h1>
          <p className="text-gray-600">Order #{order.orderNumber}</p>
          <p className="text-sm text-gray-500">
            {new Date(order.createdAt).toLocaleDateString()}
          </p>
        </div>
        <div className="text-right text-sm text-gray-600">
          <p>{order.organization?.name || 'Marketplace Supplier'}</p>
          <p>{order.organization?.email}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
        <div className="border rounded-lg p-4">
          <h3 className="font-semibold text-gray-900 mb-2">Billed To</h3>
          <p className="text-gray-700">{order.shippingAddress?.name}</p>
          <p className="text-gray-600">{order.shippingAddress?.addressLine1}</p>
          {order.shippingAddress?.addressLine2 && (
            <p className="text-gray-600">{order.shippingAddress.addressLine2}</p>
          )}
          <p className="text-gray-600">
            {order.shippingAddress?.city}, {order.shippingAddress?.state}{' '}
            {order.shippingAddress?.pincode}
          </p>
          <p className="text-gray-600">Phone: {order.shippingAddress?.phone}</p>
        </div>
        <div className="border rounded-lg p-4">
          <h3 className="font-semibold text-gray-900 mb-2">Payment Details</h3>
          <p className="text-gray-700">Payment Status: {order.paymentStatus}</p>
          <p className="text-gray-600">Order Status: {order.status}</p>
        </div>
      </div>

      <div className="border rounded-lg overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Item</th>
              <th className="px-4 py-3 text-right text-sm font-semibold text-gray-600">Quantity</th>
              <th className="px-4 py-3 text-right text-sm font-semibold text-gray-600">Price</th>
              <th className="px-4 py-3 text-right text-sm font-semibold text-gray-600">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {order.items.map((item) => (
              <tr key={item.id}>
                <td className="px-4 py-3 text-sm text-gray-900">
                  <p className="font-medium">{item.product.name}</p>
                  <p className="text-xs text-gray-500">{item.variant?.name || 'N/A'}</p>
                </td>
                <td className="px-4 py-3 text-right text-sm text-gray-600">{item.quantity}</td>
                <td className="px-4 py-3 text-right text-sm text-gray-600">
                  ₹{parseFloat(item.price.toString()).toLocaleString('en-IN')}
                </td>
                <td className="px-4 py-3 text-right text-sm text-gray-900 font-medium">
                  ₹{parseFloat(item.total.toString()).toLocaleString('en-IN')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col md:flex-row md:justify-between gap-6">
        <div className="md:w-1/2 text-sm text-gray-600">
          <p className="font-semibold text-gray-900">Notes</p>
          <p>
            Thank you for shopping with us! If you have any questions about this invoice,
            contact support.
          </p>
        </div>
        <div className="md:w-1/2 border rounded-lg p-4 text-sm space-y-2">
          <div className="flex justify-between">
            <span className="text-gray-600">Subtotal</span>
            <span className="font-medium text-gray-900">
              ₹{parseFloat(order.subtotal.toString()).toLocaleString('en-IN')}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Tax</span>
            <span className="font-medium text-gray-900">
              ₹{parseFloat(order.tax.toString()).toLocaleString('en-IN')}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Shipping</span>
            <span className="font-medium text-gray-900">
              ₹{parseFloat(order.shipping.toString()).toLocaleString('en-IN')}
            </span>
          </div>
          {parseFloat(order.discount.toString()) > 0 && (
            <div className="flex justify-between">
              <span className="text-gray-600">Discount</span>
              <span className="font-medium text-green-600">
                -₹{parseFloat(order.discount.toString()).toLocaleString('en-IN')}
              </span>
            </div>
          )}
          <div className="border-t pt-2 flex justify-between text-lg font-semibold text-gray-900">
            <span>Total</span>
            <span>₹{parseFloat(order.total.toString()).toLocaleString('en-IN')}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

