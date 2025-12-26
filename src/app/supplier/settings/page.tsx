import Link from "next/link";
import { prisma } from "@/lib/db/prisma";
import { requireSupplierSession } from "@/lib/auth/supplier-session";
import { 
  Building2, 
  DollarSign, 
  Truck, 
  Users, 
  Bell, 
  Shield, 
  FileText,
  Edit,
  CheckCircle2,
  AlertCircle
} from "lucide-react";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function SupplierSettingsPage() {
  const payload = await requireSupplierSession("/supplier/settings");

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
      commissionRate: true,
      verifiedBy: true,
      verifiedAt: true,
      createdAt: true,
    },
  });

  const [deliveryCharges, teamMembers] = await Promise.all([
    prisma.deliveryCharge.findMany({
      where: {
        organizationId: payload.organizationId,
        isActive: true,
      },
    }),
    prisma.organizationUser.findMany({
      where: {
        organizationId: payload.organizationId,
      },
      include: {
        user: {
          select: {
            name: true,
            email: true,
          },
        },
        role: {
          select: {
            name: true,
          },
        },
      },
    }),
  ]);

  if (!organization) {
    return (
      <div className="space-y-8">
        <p className="text-sm text-gray-500">
          Organization data not found. Please contact support.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section>
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
          Settings
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-gray-900">Settings</h1>
        <p className="mt-1 text-sm text-gray-600">
          Manage your organization profile, preferences, and team
        </p>
      </section>

      {/* Status Alert */}
      {(organization.status === "PENDING" || organization.onboardingStatus === "PENDING") && (
        <div className="flex items-center gap-3 rounded-lg border border-yellow-200 bg-yellow-50 px-4 py-3">
          <AlertCircle className="h-5 w-5 text-yellow-600" />
          <div>
            <p className="text-sm font-medium text-yellow-800">
              Your account is pending approval
            </p>
            <p className="text-xs text-yellow-700">
              Status: {organization.status} · Onboarding: {organization.onboardingStatus}
            </p>
          </div>
        </div>
      )}

      {/* Settings Sections */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Organization Profile */}
        <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <Building2 className="h-6 w-6 text-indigo-600" />
              <h2 className="text-lg font-semibold text-gray-900">Organization Profile</h2>
            </div>
            <Link
              href="/supplier/settings/profile/edit"
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              <Edit className="h-4 w-4" />
              Edit
            </Link>
          </div>
          <dl className="space-y-3 text-sm">
            <Row label="Name" value={organization.name} />
            <Row label="Slug" value={organization.slug} />
            <Row label="Email" value={organization.email || "—"} />
            <Row label="Phone" value={organization.phone || "—"} />
            <Row label="Website" value={organization.website || "—"} />
            <Row label="Description" value={organization.description || "—"} />
            <Row 
              label="Address" 
              value={
                organization.address 
                  ? `${organization.address}, ${organization.city || ""}, ${organization.state || ""}, ${organization.country || ""} - ${organization.pincode || ""}`
                  : "—"
              } 
            />
            <Row label="Tax ID" value={organization.taxId || "—"} />
            <Row label="GST Number" value={organization.gstNumber || "—"} />
          </dl>
        </section>

        {/* Marketplace Status */}
        <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <Shield className="h-6 w-6 text-indigo-600" />
            <h2 className="text-lg font-semibold text-gray-900">Marketplace Status</h2>
          </div>
          <dl className="space-y-3 text-sm">
            <Row 
              label="Organization Status" 
              value={
                <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${
                  organization.status === "ACTIVE"
                    ? "bg-green-100 text-green-800"
                    : organization.status === "SUSPENDED"
                    ? "bg-red-100 text-red-800"
                    : "bg-yellow-100 text-yellow-800"
                }`}>
                  {organization.status}
                </span>
              } 
            />
            <Row 
              label="Onboarding Status" 
              value={
                <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${
                  organization.onboardingStatus === "APPROVED"
                    ? "bg-green-100 text-green-800"
                    : organization.onboardingStatus === "REJECTED"
                    ? "bg-red-100 text-red-800"
                    : "bg-yellow-100 text-yellow-800"
                }`}>
                  {organization.onboardingStatus}
                </span>
              } 
            />
            <Row 
              label="Commission Rate" 
              value={`${(Number(organization.commissionRate) * 100).toFixed(2)}%`} 
            />
            {organization.verifiedAt && (
              <Row 
                label="Verified At" 
                value={new Date(organization.verifiedAt).toLocaleString()} 
              />
            )}
            <Row 
              label="Created" 
              value={new Date(organization.createdAt).toLocaleDateString()} 
            />
          </dl>
        </section>

        {/* Delivery Charges */}
        <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <Truck className="h-6 w-6 text-indigo-600" />
              <h2 className="text-lg font-semibold text-gray-900">Delivery Charges</h2>
            </div>
            <Link
              href="/supplier/shipping/charges/new"
              className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
            >
              Manage →
            </Link>
          </div>
          {deliveryCharges.length === 0 ? (
            <p className="text-sm text-gray-500">No delivery charges configured.</p>
          ) : (
            <div className="space-y-2">
              {deliveryCharges.slice(0, 3).map((charge) => (
                <div key={charge.id} className="flex items-center justify-between rounded-lg border border-gray-100 px-3 py-2">
                  <span className="text-sm text-gray-700">
                    ₹{Number(charge.minOrderValue).toFixed(2)}
                    {charge.maxOrderValue ? ` - ₹${Number(charge.maxOrderValue).toFixed(2)}` : "+"}
                  </span>
                  <span className="text-sm font-medium text-gray-900">
                    ₹{Number(charge.charge).toFixed(2)}
                  </span>
                </div>
              ))}
              {deliveryCharges.length > 3 && (
                <p className="text-xs text-gray-500">
                  +{deliveryCharges.length - 3} more rules
                </p>
              )}
            </div>
          )}
        </section>

        {/* Team Members */}
        <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <Users className="h-6 w-6 text-indigo-600" />
              <h2 className="text-lg font-semibold text-gray-900">Team Members</h2>
            </div>
            <Link
              href="/supplier/team"
              className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
            >
              Manage →
            </Link>
          </div>
          {teamMembers.length === 0 ? (
            <p className="text-sm text-gray-500">No team members found.</p>
          ) : (
            <div className="space-y-2">
              {teamMembers.slice(0, 3).map((member) => (
                <div key={member.id} className="flex items-center justify-between rounded-lg border border-gray-100 px-3 py-2">
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {member.user.name || member.user.email}
                    </p>
                    <p className="text-xs text-gray-500">{member.role.name}</p>
                  </div>
                  <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${
                    member.status === "ACTIVE"
                      ? "bg-green-100 text-green-800"
                      : "bg-gray-100 text-gray-800"
                  }`}>
                    {member.status}
                  </span>
                </div>
              ))}
              {teamMembers.length > 3 && (
                <p className="text-xs text-gray-500">
                  +{teamMembers.length - 3} more members
                </p>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Quick Links */}
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Links</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Link
            href="/supplier/settings/profile/edit"
            className="flex flex-col items-center justify-center rounded-lg border border-gray-200 bg-gray-50 px-4 py-6 text-center transition-colors hover:border-indigo-300 hover:bg-indigo-50"
          >
            <Building2 className="h-6 w-6 text-gray-400 mb-2" />
            <p className="text-sm font-medium text-gray-700">Edit Profile</p>
          </Link>
          <Link
            href="/supplier/shipping"
            className="flex flex-col items-center justify-center rounded-lg border border-gray-200 bg-gray-50 px-4 py-6 text-center transition-colors hover:border-indigo-300 hover:bg-indigo-50"
          >
            <Truck className="h-6 w-6 text-gray-400 mb-2" />
            <p className="text-sm font-medium text-gray-700">Shipping</p>
          </Link>
          <Link
            href="/supplier/team"
            className="flex flex-col items-center justify-center rounded-lg border border-gray-200 bg-gray-50 px-4 py-6 text-center transition-colors hover:border-indigo-300 hover:bg-indigo-50"
          >
            <Users className="h-6 w-6 text-gray-400 mb-2" />
            <p className="text-sm font-medium text-gray-700">Team</p>
          </Link>
          <Link
            href="/supplier/notifications"
            className="flex flex-col items-center justify-center rounded-lg border border-gray-200 bg-gray-50 px-4 py-6 text-center transition-colors hover:border-indigo-300 hover:bg-indigo-50"
          >
            <Bell className="h-6 w-6 text-gray-400 mb-2" />
            <p className="text-sm font-medium text-gray-700">Notifications</p>
          </Link>
        </div>
      </section>
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">
        {label}
      </dt>
      <dd className="text-right text-sm text-gray-700">{value}</dd>
    </div>
  );
}
