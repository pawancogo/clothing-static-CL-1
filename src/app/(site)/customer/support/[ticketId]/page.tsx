import { requireCustomerSession } from '@/lib/auth/customer-session';
import { prisma } from '@/lib/db/prisma';
import Link from 'next/link';
import { SupportTicketDetail } from '@/components/customer/SupportTicketDetail';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { BackButton } from '@/components/ui/back-button';

interface PageProps {
  params: Promise<{ ticketId: string }>;
}

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function SupportTicketDetailPage({ params }: PageProps) {
  const payload = await requireCustomerSession();

  const { ticketId } = await params;

  const ticket = await prisma.supportTicket.findFirst({
    where: { id: ticketId, userId: payload.userId },
    include: {
      messages: {
        orderBy: { createdAt: 'asc' },
        include: {
          ticket: {
            select: {
              userId: true,
            },
          },
        },
      },
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  if (!ticket) {
    return (
      <div className="space-y-6">
        <Breadcrumbs
          items={[
            { label: 'Home', href: '/' },
            { label: 'Account', href: '/customer' },
            { label: 'Support Tickets', href: '/customer/support' },
            { label: 'Ticket Not Found' },
          ]}
        />
        <div className="flex items-center gap-4">
          <BackButton href="/customer/support" />
        </div>
        <div className="space-y-4">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
            Ticket not found
          </h1>
          <p className="text-sm sm:text-base text-gray-600">
            We couldn&apos;t find this support ticket in your account. It may have been closed or the link could be incorrect.
          </p>
          <Link
            href="/customer/support"
            className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-lg hover:bg-purple-700"
          >
            Back to Support
          </Link>
        </div>
      </div>
    );
  }

  // Fetch order separately if orderId exists (since there's no relation defined)
  let order = null;
  if (ticket.orderId) {
    const orderData = await prisma.order.findUnique({
      where: { id: ticket.orderId },
      select: { orderNumber: true },
    });
    if (orderData) {
      order = orderData;
    }
  }

  // Add order to ticket object and ensure all required fields are strings
  // Serialize Date objects to ISO strings for client component
  const ticketWithOrder = {
    id: ticket.id,
    ticketNumber: ticket.ticketNumber,
    subject: ticket.subject,
    category: ticket.category || 'GENERAL',
    priority: ticket.priority || 'MEDIUM',
    status: ticket.status || 'OPEN',
    userId: ticket.userId,
    order: order ? { orderNumber: order.orderNumber } : null,
    messages: ticket.messages.map(msg => ({
      id: msg.id,
      userId: msg.userId,
      message: msg.message,
      createdAt: msg.createdAt.toISOString(),
      ticket: {
        userId: msg.ticket.userId,
      },
    })),
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Home', href: '/' },
          { label: 'Account', href: '/customer' },
          { label: 'Support Tickets', href: '/customer/support' },
          { label: `Ticket #${ticket.ticketNumber}` },
        ]}
      />
      <div className="flex items-center gap-4">
        <BackButton href="/customer/support" />
      </div>
      <SupportTicketDetail ticket={ticketWithOrder} />
    </div>
  );
}

