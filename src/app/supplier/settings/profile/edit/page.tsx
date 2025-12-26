import Link from 'next/link';
import { prisma } from '@/lib/db/prisma';
import { requireSupplierSession } from '@/lib/auth/supplier-session';
import { OrganizationProfileForm } from '@/components/supplier/OrganizationProfileForm';
import { Building2, ArrowLeft } from 'lucide-react';

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function EditOrganizationProfilePage() {
  const payload = await requireSupplierSession('/supplier/settings/profile/edit');

  const organization = await prisma.organization.findUnique({
    where: { id: payload.organizationId },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      logo: true,
      website: true,
      email: true,
      phone: true,
      address: true,
      city: true,
      state: true,
      country: true,
      pincode: true,
      taxId: true,
      gstNumber: true,
      status: true,
      onboardingStatus: true,
    },
  });

  if (!organization) {
    return (
      <div className="space-y-6">
        <p className="text-sm text-gray-500">
          Organization not found. Please contact support.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link
          href="/supplier/settings"
          className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Settings
        </Link>
      </div>

      <section>
        <div className="flex items-center gap-3 mb-2">
          <Building2 className="h-6 w-6 text-indigo-600" />
          <h1 className="text-3xl font-semibold text-gray-900">
            Edit Organization Profile
          </h1>
        </div>
        <p className="text-sm text-gray-600">
          Update your organization information and business details
        </p>
      </section>

      <OrganizationProfileForm organization={organization} />
    </div>
  );
}

