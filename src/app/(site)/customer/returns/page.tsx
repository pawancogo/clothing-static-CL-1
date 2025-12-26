import { requireCustomerSession } from '@/lib/auth/customer-session';
import { prisma } from '@/lib/db/prisma';
import { ReturnsList } from '@/components/customer/ReturnsList';
import Link from 'next/link';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { BackButton } from '@/components/ui/back-button';

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function CustomerReturnsPage() {
  const payload = await requireCustomerSession('/customer/returns');

  const returns = await prisma.return.findMany({
    where: { userId: payload.userId },
    include: {
      order: {
        select: {
          orderNumber: true,
        },
      },
      items: {
        include: {
          product: {
            select: {
              name: true,
              images: { take: 1 },
            },
          },
        },
        take: 1,
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Home', href: '/' },
          { label: 'Account', href: '/customer' },
          { label: 'My Returns' },
        ]}
      />
      <div className="flex items-center gap-4">
        <BackButton href="/customer" />
      </div>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">My Returns</h1>
        <Link
          href="/customer/returns/new"
          className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-lg hover:bg-purple-700 transition-all duration-200"
        >
          Start a Return
        </Link>
      </div>

      <ReturnsList returns={returns} />
    </div>
  );
}

