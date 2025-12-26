import Link from 'next/link';
import { prisma } from '@/lib/db/prisma';
import { requireSupplierSession } from '@/lib/auth/supplier-session';
import { SupplierSupportTicketForm } from '@/components/supplier/SupplierSupportTicketForm';
import { HelpCircle, ArrowLeft } from 'lucide-react';

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function NewSupportTicketPage() {
  const payload = await requireSupplierSession('/supplier/support/new');

  // Get recent orders for the supplier to link to tickets
  const recentOrders = await prisma.order.findMany({
    where: {
      organizationId: payload.organizationId,
    },
    select: {
      id: true,
      orderNumber: true,
      createdAt: true,
      status: true,
    },
    orderBy: { createdAt: 'desc' },
    take: 20,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link
          href="/supplier/support"
          className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Support
        </Link>
      </div>

      <section>
        <div className="flex items-center gap-3 mb-2">
          <HelpCircle className="h-6 w-6 text-indigo-600" />
          <h1 className="text-3xl font-semibold text-gray-900">
            Create Support Ticket
          </h1>
        </div>
        <p className="text-sm text-gray-600">
          Create a new support ticket to get help with your account or orders
        </p>
      </section>

      <SupplierSupportTicketForm orders={recentOrders} />
    </div>
  );
}

