import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";

export const revalidate = 0;

async function getUser(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      organizationUsers: {
        include: {
          organization: {
            select: {
              id: true,
              name: true,
              slug: true,
              status: true,
              onboardingStatus: true,
            },
          },
          role: true,
        },
        orderBy: {
          joinedAt: "desc",
        },
      },
    },
  });

  if (!user) {
    return null;
  }

  // Get audit logs for this user
  const auditLogs = await prisma.auditLog.findMany({
    where: {
      userId: user.id,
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

  // Get inviter information for each organization membership
  const orgMembershipsWithInviter = await Promise.all(
    user.organizationUsers.map(async (orgUser) => {
      let invitedByUser = null;
      if (orgUser.invitedBy) {
        invitedByUser = await prisma.user.findUnique({
          where: { id: orgUser.invitedBy },
          select: {
            id: true,
            name: true,
            email: true,
          },
        });
      }
      return {
        ...orgUser,
        invitedByUser,
      };
    })
  );

  return { user, auditLogs, orgMembershipsWithInviter };
}

export default async function UserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // Await params (Next.js 15+ requirement)
  const { id } = await params;
  const data = await getUser(id);

  if (!data) {
    notFound();
  }

  const { user, auditLogs, orgMembershipsWithInviter } = data;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/users"
            className="text-sm font-semibold text-indigo-600 hover:text-indigo-500"
          >
            ← Back to users
          </Link>
          <h1 className="mt-4 text-3xl font-semibold text-gray-900">
            {user.name || "Unnamed User"}
          </h1>
          <p className="text-sm text-gray-500">{user.email}</p>
        </div>
        <div className="flex gap-3">
          {user.emailVerified ? (
            <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
              Verified
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-600/20">
              Pending Verification
            </span>
          )}
        </div>
      </div>

      <section className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm lg:col-span-2">
          <h2 className="text-lg font-semibold text-gray-900">User Details</h2>
          <dl className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            <Detail label="Email" value={user.email} />
            <Detail label="Name" value={user.name} />
            <Detail label="Phone" value={user.phone} />
            <Detail
              label="Email Verified"
              value={
                user.emailVerified
                  ? formatDateTime(user.emailVerified)
                  : "Not verified"
              }
            />
            <Detail
              label="Account Created"
              value={formatDateTime(user.createdAt)}
            />
            <Detail
              label="Last Updated"
              value={formatDateTime(user.updatedAt)}
            />
          </dl>

          <div className="mt-8">
            <h3 className="text-sm font-semibold text-gray-900">
              Organization Memberships
            </h3>
            {orgMembershipsWithInviter.length > 0 ? (
              <ul className="mt-3 space-y-3">
                {orgMembershipsWithInviter.map((orgUser) => (
                  <li
                    key={orgUser.id}
                    className="rounded-xl border border-gray-100 px-4 py-3"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <Link
                          href={`/admin/organizations/${orgUser.organization.id}`}
                          className="text-sm font-medium text-indigo-600 hover:text-indigo-500"
                        >
                          {orgUser.organization.name}
                        </Link>
                        <p className="text-xs text-gray-500">
                          {orgUser.organization.slug}
                        </p>
                        <div className="mt-2 flex gap-2">
                          <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                            {orgUser.role.name}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${
                              orgUser.status === "ACTIVE"
                                ? "bg-emerald-50 text-emerald-700"
                                : orgUser.status === "SUSPENDED"
                                ? "bg-rose-50 text-rose-700"
                                : "bg-gray-50 text-gray-700"
                            }`}
                          >
                            {orgUser.status}
                          </span>
                        </div>
                        {orgUser.invitedByUser && (
                          <p className="mt-2 text-xs text-gray-400">
                            Invited by: {orgUser.invitedByUser.name || orgUser.invitedByUser.email}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-gray-400">
                          Joined: {formatDateTime(orgUser.joinedAt)}
                        </p>
                      </div>
                      <div className="ml-4 flex gap-2">
                        <StatusBadge status={orgUser.organization.status} />
                        <OnboardingBadge
                          status={orgUser.organization.onboardingStatus}
                        />
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-gray-500">
                User is not a member of any organization.
              </p>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900">
              Activity History
            </h2>
            {auditLogs.length > 0 ? (
              <ol className="mt-4 space-y-4">
                {auditLogs.map((log) => (
                  <li key={log.id} className="border-l-2 border-gray-100 pl-4">
                    <p className="text-sm font-medium text-gray-900">
                      {log.action.replace(/\./g, " ").replace(/\b\w/g, (l) => l.toUpperCase())}
                    </p>
                    {log.resource && (
                      <p className="text-xs text-gray-500 mt-0.5">
                        Resource: {log.resource}
                        {log.resourceId && ` (${log.resourceId.slice(0, 8)}...)`}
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
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-2 text-sm text-gray-500">
                No activity history yet.
              </p>
            )}
          </div>
        </div>
      </section>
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
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${badge.className}`}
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
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${badge.className}`}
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

