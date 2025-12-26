import { requireCustomerSession } from '@/lib/auth/customer-session';
import { prisma } from '@/lib/db/prisma';
import { ProfileForm } from '@/components/customer/ProfileForm';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { BackButton } from '@/components/ui/back-button';

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function CustomerProfilePage() {
  const payload = await requireCustomerSession('/customer/profile');

  const [user, addresses] = await Promise.all([
    prisma.user.findUnique({
      where: { id: payload.userId },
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
      where: { userId: payload.userId },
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
      <Breadcrumbs
        items={[
          { label: 'Home', href: '/' },
          { label: 'Account', href: '/customer' },
          { label: 'My Profile' },
        ]}
      />
      <div className="flex items-center gap-4">
        <BackButton href="/customer" />
      </div>
      <div>
        <h1 className="text-3xl font-bold text-gray-900">My Profile</h1>
        <p className="mt-2 text-gray-600">
          Manage your personal information and account settings
        </p>
      </div>

      <ProfileForm user={user} addresses={addresses} />
    </div>
  );
}

