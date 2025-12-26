import Link from 'next/link';
import { prisma } from '@/lib/db/prisma';
import { requireSupplierSession } from '@/lib/auth/supplier-session';
import { ProfileForm } from '@/components/customer/ProfileForm';

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function SupplierProfilePage() {
  const session = await requireSupplierSession('/supplier/profile');

  const [user, addresses] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        image: true,
        emailVerified: true,
        createdAt: true,
      },
    }),
    prisma.shippingAddress.findMany({
      where: { userId: session.userId },
      orderBy: [
        { isDefault: 'desc' },
        { createdAt: 'desc' },
      ],
    }),
  ]);

  if (!user) {
    return null;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
          Supplier profile
        </p>
        <h1 className="text-3xl font-bold text-gray-900">Personal settings</h1>
        <p className="text-gray-600">
          Keep your contact details up to date and rotate your password regularly.
        </p>
        <p className="text-sm text-gray-500">
          Need to update organization info? Head over to{' '}
          <Link href="/supplier/settings" className="font-semibold text-indigo-600 hover:text-indigo-500">
            supplier settings
          </Link>
          .
        </p>
      </div>

      <ProfileForm user={user} addresses={addresses} showAddresses={false} variant="supplier" />
    </div>
  );
}



