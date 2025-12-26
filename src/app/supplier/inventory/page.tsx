import { prisma } from "@/lib/db/prisma";
import { requireSupplierSession } from "@/lib/auth/supplier-session";
import Link from "next/link";
import { AlertTriangle, Package, TrendingDown } from "lucide-react";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

type SearchParams = {
  q?: string;
  status?: string;
  page?: string;
};

export default async function SupplierInventoryPage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams> | SearchParams;
}) {
  const payload = await requireSupplierSession("/supplier/inventory");
  const resolvedSearchParams = searchParams instanceof Promise 
    ? await searchParams 
    : (searchParams || {});

  const page = Math.max(parseInt(resolvedSearchParams.page ?? "1", 10) || 1, 1);
  const pageSize = 20;
  const skip = (page - 1) * pageSize;
  const searchQuery = resolvedSearchParams.q?.trim() || "";
  const statusFilter = resolvedSearchParams.status;

  const where: any = {
    product: { organizationId: payload.organizationId },
  };

  if (searchQuery) {
    where.OR = [
      { sku: { contains: searchQuery, mode: "insensitive" } },
      { name: { contains: searchQuery, mode: "insensitive" } },
      { product: { name: { contains: searchQuery, mode: "insensitive" } } },
    ];
  }

  if (statusFilter === "low") {
    where.stockQuantity = { lte: 10 };
    where.isActive = true;
  } else if (statusFilter === "out") {
    where.stockQuantity = { lte: 0 };
  } else if (statusFilter === "active") {
    where.isActive = true;
  }

  const [variants, total, lowStockCount, outOfStockCount] = await Promise.all([
    prisma.productVariant.findMany({
      where,
      include: {
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        _count: {
          select: {
            orderItems: true,
            cartItems: true,
          },
        },
      },
      orderBy: { stockQuantity: "asc" },
      take: pageSize,
      skip,
    }),
    prisma.productVariant.count({ where }),
    prisma.productVariant.count({
      where: {
        product: { organizationId: payload.organizationId },
        stockQuantity: { lte: 10, gt: 0 },
        isActive: true,
      },
    }),
    prisma.productVariant.count({
      where: {
        product: { organizationId: payload.organizationId },
        stockQuantity: { lte: 0 },
        isActive: true,
      },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
            Inventory Management
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-gray-900">Inventory</h1>
          <p className="mt-1 text-sm text-gray-600">
            Manage stock levels and track inventory across all product variants
          </p>
        </div>
      </div>

      {/* Alerts */}
      {(lowStockCount > 0 || outOfStockCount > 0) && (
        <div className="space-y-2">
          {lowStockCount > 0 && (
            <div className="flex items-center gap-3 rounded-lg border border-yellow-200 bg-yellow-50 px-4 py-3">
              <AlertTriangle className="h-5 w-5 text-yellow-600" />
              <p className="text-sm font-medium text-yellow-800">
                {lowStockCount} variants are running low on stock (≤10 units)
              </p>
            </div>
          )}
          {outOfStockCount > 0 && (
            <div className="flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3">
              <TrendingDown className="h-5 w-5 text-red-600" />
              <p className="text-sm font-medium text-red-800">
                {outOfStockCount} variants are out of stock
              </p>
            </div>
          )}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/supplier/inventory"
          className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            !statusFilter
              ? "bg-indigo-600 text-white"
              : "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50"
          }`}
        >
          All ({total})
        </Link>
        <Link
          href="/supplier/inventory?status=low"
          className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            statusFilter === "low"
              ? "bg-yellow-600 text-white"
              : "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50"
          }`}
        >
          Low Stock ({lowStockCount})
        </Link>
        <Link
          href="/supplier/inventory?status=out"
          className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            statusFilter === "out"
              ? "bg-red-600 text-white"
              : "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50"
          }`}
        >
          Out of Stock ({outOfStockCount})
        </Link>
        <Link
          href="/supplier/inventory?status=active"
          className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            statusFilter === "active"
              ? "bg-green-600 text-white"
              : "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50"
          }`}
        >
          Active
        </Link>
      </div>

      {/* Inventory Table */}
      <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  SKU
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Product
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Variant Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Stock Quantity
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Reserved
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Available
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Status
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {variants.map((variant) => {
                const available = variant.stockQuantity - variant.reservedQuantity;
                const isLowStock = variant.stockQuantity <= 10 && variant.stockQuantity > 0;
                const isOutOfStock = variant.stockQuantity <= 0;
                
                return (
                  <tr key={variant.id}>
                    <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-gray-900">
                      {variant.sku}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <Link
                        href={`/supplier/products/${variant.product.id}`}
                        className="font-medium text-indigo-600 hover:text-indigo-900"
                      >
                        {variant.product.name}
                      </Link>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {variant.name || "-"}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-gray-900">
                      {variant.stockQuantity}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                      {variant.reservedQuantity}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm font-medium">
                      <span className={available <= 0 ? "text-red-600" : available <= 10 ? "text-yellow-600" : "text-green-600"}>
                        {available}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm">
                      {!variant.isActive ? (
                        <span className="inline-flex rounded-full bg-gray-100 px-2 py-1 text-xs font-medium text-gray-800">
                          Inactive
                        </span>
                      ) : isOutOfStock ? (
                        <span className="inline-flex rounded-full bg-red-100 px-2 py-1 text-xs font-medium text-red-800">
                          Out of Stock
                        </span>
                      ) : isLowStock ? (
                        <span className="inline-flex rounded-full bg-yellow-100 px-2 py-1 text-xs font-medium text-yellow-800">
                          Low Stock
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-green-100 px-2 py-1 text-xs font-medium text-green-800">
                          In Stock
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-medium">
                      <Link
                        href={`/supplier/inventory/${variant.id}/edit`}
                        className="text-indigo-600 hover:text-indigo-900"
                      >
                        Update Stock
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {variants.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-sm text-gray-500">
                    No variants found.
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
                  {total} variant{total !== 1 ? 's' : ''} total
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Showing {skip + 1}-{Math.min(skip + pageSize, total)} of {total}
                </p>
              </div>
              <div className="flex gap-2">
                {page > 1 && (
                  <Link
                    href={`/supplier/inventory?page=${page - 1}${statusFilter ? `&status=${statusFilter}` : ''}`}
                    className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Previous
                  </Link>
                )}
                {page < totalPages && (
                  <Link
                    href={`/supplier/inventory?page=${page + 1}${statusFilter ? `&status=${statusFilter}` : ''}`}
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

