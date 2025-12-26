import { prisma } from "@/lib/db/prisma";
import Link from "next/link";
import { CommonFilters } from "@/components/admin/CommonFilters";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

type SearchParams = {
  q?: string;
  resource?: string;
  page?: string;
};

export default async function AdminPermissionsPage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams> | SearchParams;
}) {
  const resolvedSearchParams = searchParams instanceof Promise 
    ? await searchParams 
    : (searchParams || {});

  const page = Math.max(parseInt(resolvedSearchParams.page ?? "1", 10) || 1, 1);
  const pageSize = 15;
  const skip = (page - 1) * pageSize;
  const searchQuery = resolvedSearchParams.q?.trim() || "";
  const resourceFilter = resolvedSearchParams.resource;

  const where: any = {};
  if (searchQuery) {
    where.OR = [
      { name: { contains: searchQuery, mode: "insensitive" } },
      { slug: { contains: searchQuery, mode: "insensitive" } },
      { resource: { contains: searchQuery, mode: "insensitive" } },
      { action: { contains: searchQuery, mode: "insensitive" } },
    ];
  }

  if (resourceFilter) {
    where.resource = resourceFilter;
  }

  const [permissions, total, resources] = await Promise.all([
    prisma.permission.findMany({
      where,
      include: {
        _count: {
          select: {
            rolePermissions: true,
          },
        },
      },
      orderBy: [{ resource: "asc" }, { action: "asc" }],
      take: pageSize,
      skip,
    }),
    prisma.permission.count({ where }),
    prisma.permission.findMany({
      select: { resource: true },
      distinct: ["resource"],
      orderBy: { resource: "asc" },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const resourceOptions = resources.map((r) => ({
    value: r.resource,
    label: r.resource,
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Permissions</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage system permissions
          </p>
        </div>
        <Link
          href="/admin/permissions/new"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          Add Permission
        </Link>
      </div>

      <CommonFilters
        total={total}
        searchValue={resolvedSearchParams.q || ""}
        statusValue={resourceFilter || ""}
        searchPlaceholder="Search permissions..."
        statusOptions={resourceOptions}
        statusLabel="Resource"
        showStatusFilter={true}
        resultsPerPage={pageSize}
      />

      <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Resource
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Action
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Slug
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Roles
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {permissions.map((permission) => (
                <tr key={permission.id}>
                  <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-gray-900">
                    {permission.name}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                    {permission.resource}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                    {permission.action}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                    {permission.slug}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                    {permission._count.rolePermissions}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-medium">
                    <Link
                      href={`/admin/permissions/${permission.id}`}
                      className="text-indigo-600 hover:text-indigo-900"
                    >
                      View
                    </Link>
                    <span className="mx-2 text-gray-300">|</span>
                    <Link
                      href={`/admin/permissions/${permission.id}/edit`}
                      className="text-indigo-600 hover:text-indigo-900"
                    >
                      Edit
                    </Link>
                  </td>
                </tr>
              ))}
              {permissions.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-gray-500">
                    No permissions found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="border-t border-gray-200 px-6 py-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-900">
                  {total} result{total !== 1 ? 's' : ''} total
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Showing {skip + 1}-{Math.min(skip + pageSize, total)} of {total} results
                </p>
              </div>
              <div className="flex gap-2">
                {page > 1 && (
                  <Link
                    href={`/admin/permissions?page=${page - 1}${resolvedSearchParams.q ? `&q=${resolvedSearchParams.q}` : ''}${resourceFilter ? `&resource=${resourceFilter}` : ''}`}
                    className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Previous
                  </Link>
                )}
                {page < totalPages && (
                  <Link
                    href={`/admin/permissions?page=${page + 1}${resolvedSearchParams.q ? `&q=${resolvedSearchParams.q}` : ''}${resourceFilter ? `&resource=${resourceFilter}` : ''}`}
                    className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Next
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

