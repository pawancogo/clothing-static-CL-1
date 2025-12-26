import { requireCustomerSession } from '@/lib/auth/customer-session';
import { prisma } from '@/lib/db/prisma';
import Link from 'next/link';
import { OrderDetailsView } from '@/components/customer/OrderDetailsView';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { BackButton } from '@/components/ui/back-button';

export const revalidate = 0;
export const dynamic = 'force-dynamic';

interface OrderDetailsPageProps {
  params: Promise<{ orderId: string }>;
}

export default async function OrderDetailsPage({ params }: OrderDetailsPageProps) {
  const payload = await requireCustomerSession();
  const userId = payload.userId;
  const { orderId } = await params;

  const order = await prisma.order.findFirst({
    where: {
      id: orderId,
      userId,
    },
    include: {
      items: {
        include: {
          product: {
            include: {
              images: true,
            },
          },
          variant: true,
        },
      },
      organization: true,
      shippingAddress: true,
      payments: {
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
      deliveryLogs: {
        orderBy: { createdAt: 'desc' },
      },
      orderGroup: {
        include: {
          orders: {
            include: {
              organization: {
                select: { id: true, name: true },
              },
            },
            orderBy: { createdAt: 'asc' },
          },
        },
      },
    },
  });

  if (!order) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
          Order not found
        </h1>
        <p className="text-sm sm:text-base text-gray-600">
          We couldn&apos;t find this order in your account. It may have been cancelled or the link could be incorrect.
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

  // Serialize order - convert Decimal objects to numbers and Date objects to ISO strings
  const serializedOrder = {
    id: order.id,
    orderNumber: order.orderNumber,
    userId: order.userId,
    organizationId: order.organizationId,
    status: order.status,
    paymentStatus: order.paymentStatus,
    fulfillmentStatus: order.fulfillmentStatus,
    subtotal: Number(order.subtotal), // Convert Decimal to number
    tax: Number(order.tax), // Convert Decimal to number
    shipping: Number(order.shipping), // Convert Decimal to number
    discount: order.discount ? Number(order.discount) : 0, // Convert Decimal to number
    total: Number(order.total), // Convert Decimal to number
    currency: order.currency,
    notes: order.notes,
    createdAt: order.createdAt.toISOString(), // Convert Date to ISO string
    updatedAt: order.updatedAt.toISOString(), // Convert Date to ISO string
    shippedAt: order.shippedAt ? order.shippedAt.toISOString() : null,
    deliveredAt: order.deliveredAt ? order.deliveredAt.toISOString() : null,
    cancelledAt: order.cancelledAt ? order.cancelledAt.toISOString() : null,
    items: order.items.map((item) => ({
      id: item.id,
      quantity: item.quantity,
      total: Number(item.total), // Convert Decimal to number
      product: {
        id: item.product.id,
        name: item.product.name,
        slug: item.product.slug,
        images: item.product.images.map((img) => ({
          id: img.id,
          url: img.url,
        })),
      },
      variant: {
        id: item.variant.id,
        name: item.variant.name,
        sku: item.variant.sku,
        price: Number(item.variant.price), // Convert Decimal to number
        comparePrice: item.variant.comparePrice ? Number(item.variant.comparePrice) : null,
      },
    })),
    organization: order.organization ? {
      id: order.organization.id,
      name: order.organization.name,
      slug: order.organization.slug,
    } : null,
    shippingAddress: order.shippingAddress ? {
      id: order.shippingAddress.id,
      name: order.shippingAddress.name,
      phone: order.shippingAddress.phone,
      addressLine1: order.shippingAddress.addressLine1,
      addressLine2: order.shippingAddress.addressLine2,
      city: order.shippingAddress.city,
      state: order.shippingAddress.state,
      country: order.shippingAddress.country,
      pincode: order.shippingAddress.pincode,
      landmark: order.shippingAddress.landmark,
    } : null,
    payments: order.payments.map((payment) => ({
      id: payment.id,
      method: payment.method,
      status: payment.status,
      amount: Number(payment.amount), // Convert Decimal to number
      transactionId: payment.transactionId,
      createdAt: payment.createdAt.toISOString(), // Convert Date to ISO string
    })),
    deliveryLogs: order.deliveryLogs.map((log) => ({
      id: log.id,
      status: log.status,
      message: log.notes || log.status,
      createdAt: log.createdAt.toISOString(), // Convert Date to ISO string
    })),
    orderGroup: order.orderGroup ? {
      id: order.orderGroup.id,
      groupNumber: order.orderGroup.groupNumber,
      totalAmount: Number(order.orderGroup.totalAmount),
      orders: order.orderGroup.orders.map((ogOrder) => ({
        id: ogOrder.id,
        orderNumber: ogOrder.orderNumber,
        status: ogOrder.status,
        total: Number(ogOrder.total),
        organization: {
          id: ogOrder.organization.id,
          name: ogOrder.organization.name,
        },
      })),
    } : null,
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Home', href: '/' },
          { label: 'Account', href: '/customer' },
          { label: 'My Orders', href: '/customer/orders' },
          { label: `Order #${serializedOrder.orderNumber}` },
        ]}
      />
      <div className="flex items-center gap-4">
        <BackButton href="/customer/orders" />
      </div>
      <OrderDetailsView order={serializedOrder} />
    </div>
  );
}

