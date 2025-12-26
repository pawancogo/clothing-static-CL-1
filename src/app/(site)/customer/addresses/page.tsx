import { requireCustomerSession } from '@/lib/auth/customer-session';
import { prisma } from '@/lib/db/prisma';
import { AddressesList } from '@/components/customer/AddressesList';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { BackButton } from '@/components/ui/back-button';

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function CustomerAddressesPage() {
  const payload = await requireCustomerSession('/customer/addresses');

  const addresses = await prisma.shippingAddress.findMany({
    where: { userId: payload.userId },
    orderBy: [
      { isDefault: 'desc' },
      { createdAt: 'desc' },
    ],
  });

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Home', href: '/' },
          { label: 'Account', href: '/customer' },
          { label: 'My Addresses' },
        ]}
      />
      <div className="flex items-center gap-4">
        <BackButton href="/customer" />
      </div>
      <div>
        <h1 className="text-3xl font-bold text-gray-900">My Addresses</h1>
        <p className="mt-2 text-gray-600">
          Manage your shipping addresses
        </p>
      </div>

      <AddressesList initialAddresses={addresses} />
    </div>
  );
}

