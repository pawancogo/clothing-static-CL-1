import Link from 'next/link';
import { requireCustomerSession } from '@/lib/auth/customer-session';
import { prisma } from '@/lib/db/prisma';
import { SupportTicketsList } from '@/components/customer/SupportTicketsList';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { BackButton } from '@/components/ui/back-button';

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function CustomerSupportPage() {
  const payload = await requireCustomerSession('/customer/support');

  const tickets = await prisma.supportTicket.findMany({
    where: { userId: payload.userId },
    include: {
      messages: {
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
      _count: {
        select: {
          messages: true,
        },
      },
    },
    orderBy: { updatedAt: 'desc' },
  });

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Home', href: '/' },
          { label: 'Account', href: '/customer' },
          { label: 'Support Tickets' },
        ]}
      />
      <div className="flex items-center gap-4">
        <BackButton href="/customer" />
      </div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Support Tickets</h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Get help with your orders and account
          </p>
        </div>
        <Link
          href="/customer/support/new"
          className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-lg hover:bg-purple-700 transition-all duration-200"
        >
          Create Ticket
        </Link>
      </div>

      <SupportTicketsList tickets={tickets} />
    </div>
  );
}

