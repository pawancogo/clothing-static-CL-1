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
    <div className="space-y-8 text-gray-900 dark:text-slate-100">
      <div className="flex flex-col gap-4 rounded-3xl border border-gray-200/70 bg-white/90 p-6 shadow-xl shadow-gray-200/50 backdrop-blur dark:border-slate-800/60 dark:bg-slate-900/70 dark:shadow-black/30 md:flex-row md:items-center md:justify-between">
        <div>
          <Link
            href="/admin/suppliers"
            className="text-sm font-semibold text-indigo-600 hover:text-indigo-500"
          >
            ← Back to suppliers
          </Link>
          <h1 className="mt-3 text-3xl font-semibold">
            {organization.name}
          </h1>
          <p className="text-sm text-gray-500 dark:text-slate-400">{organization.slug}</p>
        </div>
        <div className="flex flex-col gap-3">
          <div className="flex gap-3">
            <StatusBadge status={organization.status} />
            <OnboardingBadge status={organization.onboardingStatus} />
          </div>
            <div className="flex flex-wrap gap-2">
              <OrganizationActions
                organizationId={organization.id}
                onboardingStatus={organization.onboardingStatus}
                status={organization.status}
              />
              <Link
                href={`/admin/suppliers/new?parentId=${organization.id}`}
                className="inline-flex items-center rounded-full border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                Invite child supplier
              </Link>
            </div>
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
        <div className="rounded-2xl border border-gray-200/70 bg-white/90 p-6 shadow-lg shadow-gray-200/40 backdrop-blur dark:border-slate-800/60 dark:bg-slate-900/70 dark:shadow-black/30 lg:col-span-2">
          <h2 className="text-lg font-semibold">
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
            <h3 className="text-sm font-semibold">Owner</h3>
            {owner ? (
              <div className="mt-3 rounded-xl border border-gray-100/70 bg-gray-50/80 p-4 dark:border-slate-800/60 dark:bg-slate-800/60">
                <p className="text-sm font-medium">
                  {owner.user.name || owner.user.email}
                </p>
                <p className="text-sm text-gray-500 dark:text-slate-400">{owner.user.email}</p>
                {owner.user.phone && (
                  <p className="text-sm text-gray-500 dark:text-slate-400">{owner.user.phone}</p>
                )}
              </div>
            ) : (
              <p className="mt-3 text-sm text-gray-500 dark:text-slate-400">
                No owner assigned yet.
              </p>
            )}
          </div>

          {organization.verifiedBy && organization.verifiedAt && (
            <div className="mt-8">
              <h3 className="text-sm font-semibold">
                Verification Details
              </h3>
              <div className="mt-3 rounded-xl border border-emerald-100/70 bg-emerald-50/80 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/10">
                <p className="text-sm font-medium">
                  Verified by: {verifiedByUser?.name || verifiedByUser?.email || "Unknown"}
                </p>
                <p className="text-sm text-gray-500 dark:text-slate-200">
                  {verifiedByUser?.email}
                </p>
                <p className="text-xs text-gray-400 dark:text-slate-400 mt-1">
                  Verified on: {formatDateTime(organization.verifiedAt)}
                </p>
              </div>
            </div>
          )}

          <div className="mt-8">
            <h3 className="text-sm font-semibold">
              Team members
            </h3>
            {organization.users.length > 0 ? (
              <ul className="mt-3 space-y-3">
                {organization.users.map((member) => (
                  <li
                    key={member.id}
                    className="rounded-xl border border-gray-100/70 px-4 py-3 dark:border-slate-800/60 dark:bg-slate-900/60"
                  >
                    <p className="text-sm font-medium">
                      {member.user.name || member.user.email}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-slate-400">
                      {member.role.name} · {member.status}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-gray-500 dark:text-slate-400">
                No team members added yet.
              </p>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-gray-200/70 bg-white/90 p-6 shadow-lg shadow-gray-200/40 backdrop-blur dark:border-slate-800/60 dark:bg-slate-900/70 dark:shadow-black/30">
            <h2 className="text-lg font-semibold">
              Compliance documents
            </h2>
            <p className="mt-2 text-sm text-gray-500 dark:text-slate-400">
              Document uploads are not available in this environment yet.
            </p>
            <p className="mt-3 rounded-lg bg-indigo-50/80 px-4 py-3 text-xs text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-200">
              Once the file upload pipeline is wired, this panel will list GST,
              PAN, address proofs, and other KYC files for quick review.
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200/70 bg-white/90 p-6 shadow-lg shadow-gray-200/40 backdrop-blur dark:border-slate-800/60 dark:bg-slate-900/70 dark:shadow-black/30">
            <h2 className="text-lg font-semibold">
              Action History
            </h2>
            {auditLogs.length > 0 ? (
              <ol className="mt-4 space-y-4">
                {auditLogs.map((log) => (
                  <li key={log.id} className="border-l-2 border-gray-100/70 pl-4 dark:border-slate-800/60">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="text-sm font-medium">
                          {log.action.replace(/\./g, " ").replace(/\b\w/g, (l) => l.toUpperCase())}
                        </p>
                        {log.user && (
                          <p className="text-xs text-gray-500 mt-0.5 dark:text-slate-400">
                            By: {log.user.name || log.user.email}
                          </p>
                        )}
                        <p className="text-xs text-gray-400 mt-1 dark:text-slate-500">
                          {formatDateTime(log.createdAt)}
                        </p>
                        {log.changes && (
                          <details className="mt-2">
                            <summary className="text-xs text-gray-500 cursor-pointer hover:text-gray-700 dark:text-slate-400">
                              View details
                            </summary>
                            <pre className="mt-2 rounded-lg bg-gray-50/80 p-3 text-xs text-gray-600 overflow-x-auto dark:bg-slate-800/60 dark:text-slate-200">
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
    <div className="rounded-2xl border border-gray-200/70 bg-white/90 p-5 shadow-md shadow-gray-200/50 backdrop-blur dark:border-slate-800/60 dark:bg-slate-900/70 dark:shadow-black/30">
      <p className="text-sm font-medium text-gray-500 dark:text-slate-400">{label}</p>
      <p className="mt-2 text-2xl font-semibold">{value}</p>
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


