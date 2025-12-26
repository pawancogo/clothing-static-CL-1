import { requireCustomerSession } from '@/lib/auth/customer-session';
import { prisma } from '@/lib/db/prisma';
import { SupportTicketForm } from '@/components/customer/SupportTicketForm';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { BackButton } from '@/components/ui/back-button';

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function NewSupportTicketPage() {
  const payload = await requireCustomerSession('/customer/support/new');

  const orders = await prisma.order.findMany({
    where: { userId: payload.userId },
    select: {
      id: true,
      orderNumber: true,
    },
    orderBy: { createdAt: 'desc' },
    take: 20,
  });

  return (
    <div className="space-y-6 max-w-3xl overflow-visible">
      <Breadcrumbs
        items={[
          { label: 'Home', href: '/' },
          { label: 'Account', href: '/customer' },
          { label: 'Support Tickets', href: '/customer/support' },
          { label: 'Create Ticket' },
        ]}
      />
      <div className="flex items-center gap-4">
        <BackButton href="/customer/support" />
      </div>
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Create Support Ticket</h1>
        <p className="mt-2 text-gray-600">
          Tell us how we can help you
        </p>
      </div>

      <SupportTicketForm orders={orders} />
    </div>
  );
}

