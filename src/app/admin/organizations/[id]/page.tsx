import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { OrganizationActions } from "@/components/admin/OrganizationActions";

export const revalidate = 0;

async function getOrganization(id: string) {
  const organization = await prisma.organization.findUnique({
    where: { id },
    include: {
      users: {
        include: {
          user: true,
          role: true,
        },
        orderBy: {
          role: {
            slug: "asc",
          },
        },
      },
      _count: {
        select: {
          products: true,
          orders: true,
          returns: true,
          supportTickets: true,
        },
      },
    },
  });

  if (!organization) {
    return null;
  }

  // Get user who verified this organization
  let verifiedByUser = null;
  if (organization.verifiedBy) {
    verifiedByUser = await prisma.user.findUnique({
      where: { id: organization.verifiedBy },
      select: {
        id: true,
        name: true,
        email: true,
      },
    });
  }

  // Get audit logs with user information
  const auditLogs = await prisma.auditLog.findMany({
    where: {
      resource: "organization",
      resourceId: organization.id,
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return { organization, auditLogs, verifiedByUser };
}

export default async function OrganizationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // Await params (Next.js 15+ requirement)
  const { id } = await params;
  const data = await getOrganization(id);

  if (!data) {
    notFound();
  }

  const { organization, auditLogs, verifiedByUser } = data;

  const owner = organization.users.find(
    (user) => user.role.slug === "supplier-owner"
  );

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/organizations"
            className="text-sm font-semibold text-indigo-600 hover:text-indigo-500"
          >
            ← Back to organizations
          </Link>
          <h1 className="mt-4 text-3xl font-semibold text-gray-900">
            {organization.name}
          </h1>
          <p className="text-sm text-gray-500">{organization.slug}</p>
        </div>
        <div className="flex flex-col gap-3">
          <div className="flex gap-3">
            <StatusBadge status={organization.status} />
            <OnboardingBadge status={organization.onboardingStatus} />
          </div>
          <OrganizationActions
            organizationId={organization.id}
            onboardingStatus={organization.onboardingStatus}
            status={organization.status}
          />
        </div>
      </div>

      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Products" value={organization._count.products} />
        <StatCard label="Orders" value={organization._count.orders} />
        <StatCard label="Returns" value={organization._count.returns} />
        <StatCard
          label="Support Tickets"
          value={organization._count.supportTickets}
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm lg:col-span-2">
          <h2 className="text-lg font-semibold text-gray-900">
            Organization details
          </h2>
          <dl className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            <Detail label="City" value={organization.city} />
            <Detail label="State" value={organization.state} />
            <Detail label="Country" value={organization.country} />
            <Detail label="Pincode" value={organization.pincode} />
            <Detail label="Email" value={organization.email} />
            <Detail label="Phone" value={organization.phone} />
            <Detail label="GST Number" value={organization.gstNumber} />
            <Detail label="Tax ID" value={organization.taxId} />
          </dl>

          <div className="mt-8">
            <h3 className="text-sm font-semibold text-gray-900">Owner</h3>
            {owner ? (
              <div className="mt-3 rounded-xl border border-gray-100 bg-gray-50 p-4">
                <p className="text-sm font-medium text-gray-900">
                  {owner.user.name || owner.user.email}
                </p>
                <p className="text-sm text-gray-500">{owner.user.email}</p>
                {owner.user.phone && (
                  <p className="text-sm text-gray-500">{owner.user.phone}</p>
                )}
              </div>
            ) : (
              <p className="mt-3 text-sm text-gray-500">
                No owner assigned yet.
              </p>
            )}
          </div>

          {organization.verifiedBy && organization.verifiedAt && (
            <div className="mt-8">
              <h3 className="text-sm font-semibold text-gray-900">
                Verification Details
              </h3>
              <div className="mt-3 rounded-xl border border-emerald-100 bg-emerald-50 p-4">
                <p className="text-sm font-medium text-gray-900">
                  Verified by: {verifiedByUser?.name || verifiedByUser?.email || "Unknown"}
                </p>
                <p className="text-sm text-gray-500">
                  {verifiedByUser?.email}
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  Verified on: {formatDateTime(organization.verifiedAt)}
                </p>
              </div>
            </div>
          )}

          <div className="mt-8">
            <h3 className="text-sm font-semibold text-gray-900">
              Team members
            </h3>
            {organization.users.length > 0 ? (
              <ul className="mt-3 space-y-3">
                {organization.users.map((member) => (
                  <li
                    key={member.id}
                    className="rounded-xl border border-gray-100 px-4 py-3"
                  >
                    <p className="text-sm font-medium text-gray-900">
                      {member.user.name || member.user.email}
                    </p>
                    <p className="text-sm text-gray-500">
                      {member.role.name} · {member.status}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-gray-500">
                No team members added yet.
              </p>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900">
              Compliance documents
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              Document uploads are not available in this environment yet.
            </p>
            <p className="mt-3 rounded-lg bg-indigo-50 px-4 py-3 text-xs text-indigo-700">
              Once the file upload pipeline is wired, this panel will list GST,
              PAN, address proofs, and other KYC files for quick review.
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900">
              Action History
            </h2>
            {auditLogs.length > 0 ? (
              <ol className="mt-4 space-y-4">
                {auditLogs.map((log) => (
                  <li key={log.id} className="border-l-2 border-gray-100 pl-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-900">
                          {log.action.replace(/\./g, " ").replace(/\b\w/g, (l) => l.toUpperCase())}
                        </p>
                        {log.user && (
                          <p className="text-xs text-gray-500 mt-0.5">
                            By: {log.user.name || log.user.email}
                          </p>
                        )}
                        <p className="text-xs text-gray-400 mt-1">
                          {formatDateTime(log.createdAt)}
                        </p>
                        {log.changes && (
                          <details className="mt-2">
                            <summary className="text-xs text-gray-500 cursor-pointer hover:text-gray-700">
                              View details
                            </summary>
                            <pre className="mt-2 rounded-lg bg-gray-50 p-3 text-xs text-gray-600 overflow-x-auto">
                              {JSON.stringify(log.changes, null, 2)}
                            </pre>
                          </details>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-2 text-sm text-gray-500">
                No action history yet.
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-gray-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-gray-900">{value}</p>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">
        {label}
      </dt>
      <dd className="mt-1 text-sm text-gray-900">
        {value || <span className="text-gray-400">Not provided</span>}
      </dd>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<
    string,
    { label: string; className: string }
  > = {
    PENDING: {
      label: "Pending",
      className: "bg-amber-50 text-amber-700 ring-amber-600/20",
    },
    ACTIVE: {
      label: "Active",
      className: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    },
    SUSPENDED: {
      label: "Suspended",
      className: "bg-rose-50 text-rose-700 ring-rose-600/20",
    },
    REJECTED: {
      label: "Rejected",
      className: "bg-gray-100 text-gray-600 ring-gray-500/20",
    },
  };

  const badge = map[status] ?? map.PENDING;

  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${badge.className}`}
    >
      {badge.label}
    </span>
  );
}

function OnboardingBadge({ status }: { status: string }) {
  const map: Record<
    string,
    { label: string; className: string }
  > = {
    PENDING: {
      label: "Awaiting review",
      className: "bg-yellow-50 text-yellow-700 ring-yellow-600/20",
    },
    APPROVED: {
      label: "Approved",
      className: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    },
    REJECTED: {
      label: "Rejected",
      className: "bg-rose-50 text-rose-700 ring-rose-600/20",
    },
  };

  const badge = map[status] ?? map.PENDING;

  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${badge.className}`}
    >
      {badge.label}
    </span>
  );
}

function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "numeric",
  }).format(date);
}


