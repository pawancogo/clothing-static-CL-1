import { requireCustomerSession } from '@/lib/auth/customer-session';
import { prisma } from '@/lib/db/prisma';
import { ReturnCreationForm } from '@/components/customer/ReturnCreationForm';
import Link from 'next/link';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { BackButton } from '@/components/ui/back-button';

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function NewReturnPage() {
  const payload = await requireCustomerSession('/customer/returns/new');

  const eligibleOrders = await prisma.order.findMany({
    where: {
      userId: payload.userId,
      status: { in: ['DELIVERED', 'SHIPPED'] },
    },
    include: {
      items: {
        include: {
          product: {
            include: { images: { take: 1 } },
          },
          variant: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 10,
  });

  if (eligibleOrders.length === 0) {
    return (
      <div className="space-y-6">
        <Breadcrumbs
          items={[
            { label: 'Home', href: '/' },
            { label: 'Account', href: '/customer' },
            { label: 'My Returns', href: '/customer/returns' },
            { label: 'Start a Return' },
          ]}
        />
        <div className="flex items-center gap-4">
          <BackButton href="/customer/returns" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Start a Return</h1>
          <p className="mt-2 text-gray-600">
            You don't have any delivered orders eligible for return right now.
          </p>
        </div>
        <Link
          href="/customer/orders"
          className="inline-flex items-center px-4 py-2 text-sm font-medium text-indigo-600 hover:text-indigo-500"
        >
          View Orders
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Home', href: '/' },
          { label: 'Account', href: '/customer' },
          { label: 'My Returns', href: '/customer/returns' },
          { label: 'Start a Return' },
        ]}
      />
      <div className="flex items-center gap-4">
        <BackButton href="/customer/returns" />
      </div>
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Start a Return</h1>
        <p className="mt-2 text-gray-600">
          Select the order and items you want to return
        </p>
      </div>

      <ReturnCreationForm
        orders={eligibleOrders.map((order) => ({
          id: order.id,
          orderNumber: order.orderNumber,
          createdAt: order.createdAt,
          items: order.items.map((item) => ({
            id: item.id,
            quantity: item.quantity,
            product: {
              name: item.product.name,
              images: item.product.images.map((img) => ({ url: img.url })),
            },
            variant: {
              name: item.variant.name || 'N/A',
            },
          })),
        }))}
      />
    </div>
  );
}

