import { requireCustomerSession } from '@/lib/auth/customer-session';
import { prisma } from '@/lib/db/prisma';
import { AccountSettingsForm } from '@/components/customer/AccountSettingsForm';

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function AccountSettingsPage() {
  const payload = await requireCustomerSession('/customer/settings');

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: {
      id: true,
      email: true,
      name: true,
    },
  });

  if (!user) {
    return null;
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Account Settings</h1>
        <p className="mt-2 text-gray-600">
          Manage your account security and preferences
        </p>
      </div>

      <AccountSettingsForm user={user} />
    </div>
  );
}

