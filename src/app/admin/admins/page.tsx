import { prisma } from "@/lib/db/prisma";
import Link from "next/link";
import { CommonFilters } from "@/components/admin/CommonFilters";
import { Pagination } from "@/components/admin/Pagination";
import { Badge, DateDisplay, Table, TableHeader, TableBody, TableRow, Th, Td, ActionLink, ActionGroup, EmptyState } from "@/components/ui";
import { ADMIN_ROLE_SLUGS } from "@/lib/auth/roles";
import { ResendAdminInviteButton } from "@/components/admin/ResendAdminInviteButton";

export const revalidate = 0;

type SearchParams = {
  q?: string;
  status?: string;
  page?: string;
  perPage?: string;
};

const PER_PAGE_OPTIONS = [10, 15, 25, 50, 100];

export default async function AdminAdminsPage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams> | SearchParams;
}) {
  const resolvedSearchParams = searchParams instanceof Promise 
    ? await searchParams 
    : (searchParams || {});

  const requestedPage = Math.max(parseInt(resolvedSearchParams.page ?? "1", 10) || 1, 1);
  const parsedPerPage = parseInt(resolvedSearchParams.perPage ?? "", 10);
  const pageSize = PER_PAGE_OPTIONS.includes(parsedPerPage) ? parsedPerPage : 15;
  const searchQuery = resolvedSearchParams.q?.trim() || "";
  const statusFilter = resolvedSearchParams.status;

  // Get platform organization
  const platformOrg = await prisma.organization.findUnique({
    where: { slug: "platform" },
  });

  if (!platformOrg) {
    return (
      <div className="space-y-8">
        <header>
          <h1 className="text-3xl font-semibold text-gray-900">Admins</h1>
          <p className="mt-2 text-sm text-gray-500">
            Platform organization not found. Please run database seed.
          </p>
        </header>
      </div>
    );
  }

  // Get admin roles
  const adminRoles = await prisma.role.findMany({
    where: { slug: { in: [...ADMIN_ROLE_SLUGS] } },
    orderBy: { name: "asc" },
  });

  if (adminRoles.length === 0) {
    return (
      <div className="space-y-8">
        <header>
          <h1 className="text-3xl font-semibold text-gray-900">Admins</h1>
          <p className="mt-2 text-sm text-gray-500">
            Admin roles not found. Please run database seed.
          </p>
        </header>
      </div>
    );
  }

  // Build where clause
  const where: any = {
    organizationId: platformOrg.id,
    roleId: { in: adminRoles.map((role) => role.id) },
  };

  if (searchQuery) {
    where.user = {
      OR: [
        { name: { contains: searchQuery, mode: "insensitive" } },
        { email: { contains: searchQuery, mode: "insensitive" } },
      ],
    };
  }

  if (statusFilter === "verified") {
    where.user = {
      ...where.user,
      emailVerified: { not: null },
    };
  } else if (statusFilter === "pending") {
    where.user = {
      ...where.user,
      emailVerified: null,
    };
  }

  const total = await prisma.organizationUser.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(requestedPage, totalPages);
  const skip = (currentPage - 1) * pageSize;

  // Get admin users with pagination
  const adminUsers = await prisma.organizationUser.findMany({
    where,
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          emailVerified: true,
          createdAt: true,
        },
      },
      role: true,
    },
    orderBy: { createdAt: "desc" },
    take: pageSize,
    skip,
  });

  // Get inviter information for each admin
  const adminsWithInviter = await Promise.all(
    adminUsers.map(async (adminUser) => {
      let invitedByUser = null;
      if (adminUser.invitedBy) {
        invitedByUser = await prisma.user.findUnique({
          where: { id: adminUser.invitedBy },
          select: {
            id: true,
            name: true,
            email: true,
          },
        });
      }
      return {
        ...adminUser,
        invitedByUser,
      };
    })
  );

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
            Access Control
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-gray-900">Administrators</h1>
          <p className="mt-1 text-sm text-gray-600">
            Manage platform administrators and their access.
          </p>
        </div>
        <Link
          href="/admin/admins/invite"
          className="inline-flex items-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          Invite Admin
        </Link>
      </header>

      <section className="rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="p-6">
          <CommonFilters
            total={total}
            searchPlaceholder="Search by name or email"
            statusOptions={[
              { value: "verified", label: "Verified" },
              { value: "pending", label: "Pending Verification" },
            ]}
            statusLabel="Verification Status"
            showStatusFilter={true}
            resultsPerPage={pageSize}
          />
        </div>
        <div className="overflow-x-auto px-6">
          <Table>
            <TableHeader>
              <TableRow>
                <Th>Admin</Th>
                <Th>Status</Th>
                <Th>Role</Th>
                <Th>Invited By</Th>
                <Th>Joined</Th>
                <Th>Actions</Th>
              </TableRow>
            </TableHeader>
            <TableBody>
              {adminsWithInviter.length === 0 ? (
                <EmptyState
                  message="No administrators found"
                  colSpan={5}
                />
              ) : (
                adminsWithInviter.map((adminUser) => (
                  <TableRow key={adminUser.id}>
                    <Td>
                      <p className="text-sm font-medium text-gray-900">
                        {adminUser.user.name || "Unnamed admin"}
                      </p>
                      <p className="text-xs text-gray-500">{adminUser.user.email}</p>
                    </Td>
                    <Td>
                      <div className="space-y-1">
                        <Badge variant={adminUser.user.emailVerified ? "success" : "warning"} size="sm">
                          {adminUser.user.emailVerified ? "Verified" : "Pending Verification"}
                        </Badge>
                        <div>
                          <Badge variant="info" size="sm">
                            {adminUser.status}
                          </Badge>
                        </div>
                      </div>
                    </Td>
                    <Td>
                      <Badge variant="neutral" size="sm">
                        {adminUser.role.name}
                      </Badge>
                    </Td>
                    <Td>
                      {adminUser.invitedByUser ? (
                        <>
                          <p className="text-sm text-gray-900">
                            {adminUser.invitedByUser.name || adminUser.invitedByUser.email}
                          </p>
                          <p className="text-xs text-gray-500">
                            {adminUser.invitedByUser.email}
                          </p>
                        </>
                      ) : (
                        <span className="text-xs text-gray-400">System</span>
                      )}
                    </Td>
                    <Td>
                      <DateDisplay date={adminUser.joinedAt} showTimeAgo />
                    </Td>
                    <Td>
                      <ActionGroup>
                        <div className="flex flex-col gap-1">
                          <ActionLink href={`/admin/users/${adminUser.user.id}`} LinkComponent={Link}>
                            View
                          </ActionLink>
                          <ActionLink href={`/admin/users/${adminUser.user.id}/edit`} LinkComponent={Link} variant="secondary">
                            Edit
                          </ActionLink>
                        </div>
                        {!adminUser.user.emailVerified && (
                          <ResendAdminInviteButton userId={adminUser.user.id} />
                        )}
                      </ActionGroup>
                    </Td>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          basePath="/admin/admins"
          perPage={pageSize}
          perPageOptions={PER_PAGE_OPTIONS}
          totalItems={total}
        />
      </section>
    </div>
  );
}


