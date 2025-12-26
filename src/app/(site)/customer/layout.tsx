import { CustomerSidebar } from '@/components/customer/CustomerSidebar';
import { CustomerMobileNav } from '@/components/customer/CustomerMobileNav';
import { prisma } from '@/lib/db/prisma';
import { requireCustomerSession } from '@/lib/auth/customer-session';

export default async function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const payload = await requireCustomerSession('/customer');

  const cartCount = await prisma.cartItem.count({
    where: { userId: payload.userId },
  });

  const openSupportCount = await prisma.supportTicket.count({
    where: {
      userId: payload.userId,
      status: { in: ['OPEN', 'IN_PROGRESS', 'WAITING_CUSTOMER'] },
    },
  });

  const badgeCounts: Record<string, number> = {
    '/customer/cart': cartCount,
    '/customer/support': openSupportCount,
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* SiteHeader rendered at root layout */}
      <div className="flex-1 flex">
        <CustomerSidebar badgeCounts={badgeCounts} />
        <main className="flex-1 lg:ml-0">
          <div className="container mx-auto px-4 py-6 lg:py-8">
            {children}
          </div>
        </main>
      </div>
      <CustomerMobileNav badgeCounts={badgeCounts} />
      {/* Footer rendered in site layout */}
    </div>
  );
}

