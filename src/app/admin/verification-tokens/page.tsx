import { prisma } from "@/lib/db/prisma";
import Link from "next/link";
import { CommonFilters } from "@/components/admin/CommonFilters";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

type SearchParams = {
  q?: string;
  type?: string;
  page?: string;
};

export default async function AdminVerificationTokensPage({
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
  const typeFilter = resolvedSearchParams.type;

  const where: any = {};
  if (searchQuery) {
    where.OR = [
      { user: { email: { contains: searchQuery, mode: "insensitive" } } },
      { token: { contains: searchQuery, mode: "insensitive" } },
      { code: { contains: searchQuery, mode: "insensitive" } },
    ];
  }

  if (typeFilter) {
    where.type = typeFilter;
  }

  const [tokens, total] = await Promise.all([
    prisma.verificationToken.findMany({
      where,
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
      take: pageSize,
      skip,
    }),
    prisma.verificationToken.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const typeOptions = [
    { value: "EMAIL_VERIFICATION", label: "Email Verification" },
    { value: "PASSWORD_RESET", label: "Password Reset" },
    { value: "SUPPLIER_INVITATION", label: "Supplier Invitation" },
    { value: "ADMIN_INVITATION", label: "Admin Invitation" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Verification Tokens</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage verification tokens
          </p>
        </div>
      </div>

      <CommonFilters
        total={total}
        searchValue={resolvedSearchParams.q || ""}
        statusValue={typeFilter || ""}
        searchPlaceholder="Search by user email, token, or code..."
        statusOptions={typeOptions}
        statusLabel="Type"
        showStatusFilter={true}
        resultsPerPage={pageSize}
      />

      <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  User
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Token
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Code
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Expires At
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Used At
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {tokens.map((token) => (
                <tr key={token.id}>
                  <td className="whitespace-nowrap px-6 py-4 text-sm">
                    <div className="font-medium text-gray-900">{token.user.name || "N/A"}</div>
                    <div className="text-gray-500">{token.user.email}</div>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm">
                    <span className="inline-flex rounded-full bg-blue-100 px-2 py-1 text-xs font-medium text-blue-800">
                      {token.type.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    <span className="truncate max-w-xs block font-mono text-xs" title={token.token}>
                      {token.token.substring(0, 20)}...
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                    {token.code || "-"}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                    {new Date(token.expiresAt).toLocaleString()}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                    {token.usedAt ? new Date(token.usedAt).toLocaleString() : (
                      <span className="text-green-600">Not used</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-medium">
                    <Link
                      href={`/admin/verification-tokens/${token.id}`}
                      className="text-indigo-600 hover:text-indigo-900"
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))}
              {tokens.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-gray-500">
                    No verification tokens found.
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
                    href={`/admin/verification-tokens?page=${page - 1}${resolvedSearchParams.q ? `&q=${resolvedSearchParams.q}` : ''}${typeFilter ? `&type=${typeFilter}` : ''}`}
                    className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Previous
                  </Link>
                )}
                {page < totalPages && (
                  <Link
                    href={`/admin/verification-tokens?page=${page + 1}${resolvedSearchParams.q ? `&q=${resolvedSearchParams.q}` : ''}${typeFilter ? `&type=${typeFilter}` : ''}`}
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

