import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db/prisma';
import { getAuthTokenFromServer } from '@/lib/auth/server';
import { verifyToken } from '@/lib/auth/jwt';
import { userHasAdminRole } from '@/lib/auth/roles';
import { ProfileForm } from '@/components/customer/ProfileForm';

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function AdminProfilePage() {
  const token = await getAuthTokenFromServer();
  if (!token) {
    redirect('/auth/login?accountType=admin&redirectTo=/admin/profile');
  }

  const payload = verifyToken(token);
  if (!payload?.userId || !userHasAdminRole(payload.roles)) {
    redirect('/auth/login?accountType=admin&redirectTo=/admin/profile');
  }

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
    redirect('/auth/login?accountType=admin&redirectTo=/admin/profile');
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
          Account
        </p>
        <h1 className="mt-2 text-3xl font-bold text-gray-900">Admin profile</h1>
        <p className="mt-2 text-gray-600">
          Update your personal details and keep your credentials secure.
        </p>
      </div>

      <ProfileForm user={user} addresses={addresses} showAddresses={false} variant="admin" />
    </div>
  );
}



