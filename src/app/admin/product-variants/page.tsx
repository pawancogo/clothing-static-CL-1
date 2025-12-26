import { prisma } from "@/lib/db/prisma";
import Link from "next/link";
import { CommonFilters } from "@/components/admin/CommonFilters";
import React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SupplierFilterControls } from "@/components/admin/SupplierFilterControls";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

type SearchParams = {
  q?: string;
  status?: string;
  page?: string;
  org?: string;
};

export default async function AdminProductVariantsPage({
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
  const statusFilter = resolvedSearchParams.status;
  const supplierFilter = resolvedSearchParams.org;

  const where: any = {};
  if (searchQuery) {
    where.OR = [
      { sku: { contains: searchQuery, mode: "insensitive" } },
      { name: { contains: searchQuery, mode: "insensitive" } },
      { product: { name: { contains: searchQuery, mode: "insensitive" } } },
    ];
  }

  if (statusFilter === "active") {
    where.isActive = true;
  } else if (statusFilter === "inactive") {
    where.isActive = false;
  }

  if (supplierFilter) {
    where.product = {
      is: {
        organizationId: supplierFilter,
      },
    };
  }

  const [variants, total, organizations] = await Promise.all([
    prisma.productVariant.findMany({
      where,
      include: {
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
            organization: {
              select: {
                name: true,
              },
            },
          },
        },
        variantAttributes: {
          include: {
            attributeDefinition: {
              include: {
                attributeValues: {
                  where: { isActive: true },
                  take: 1,
                },
              },
            },
          },
        },
      },
      orderBy: [
        { product: { name: "asc" } },
        { price: "asc" },
        { createdAt: "asc" },
      ],
      take: pageSize,
      skip,
    }),
    prisma.productVariant.count({ where }),
    prisma.organization.findMany({
      where: { deletedAt: null },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const variantCountByProduct = variants.reduce<Record<string, number>>((acc, variant) => {
    acc[variant.productId] = (acc[variant.productId] ?? 0) + 1;
    return acc;
  }, {});
  const statusOptions = [
    { value: "active", label: "Active" },
    { value: "inactive", label: "Inactive" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Product Variants</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage product variants
          </p>
        </div>
      </div>

      <CommonFilters
        total={total}
        searchValue={resolvedSearchParams.q || ""}
        statusValue={statusFilter || ""}
        searchPlaceholder="Search variants by SKU, name..."
        statusOptions={statusOptions}
        statusLabel="Status"
        showStatusFilter={true}
        resultsPerPage={pageSize}
      >
        <SupplierFilterControls
          suppliers={organizations}
          initialSupplierId={supplierFilter}
          basePath="/admin/product-variants"
          preserveParams={{
            q: resolvedSearchParams.q,
            status: resolvedSearchParams.status,
          }}
          label="Supplier"
          wrap={false}
          className="flex flex-col gap-1"
      />
      </CommonFilters>

      <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <Table className="min-w-full">
            <TableHeader className="bg-gray-50">
              <TableRow>
                <TableHead className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Product
                </TableHead>
                <TableHead className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Variant
                </TableHead>
                <TableHead className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Attributes
                </TableHead>
                <TableHead className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  SKU
                </TableHead>
                <TableHead className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Price
                </TableHead>
                <TableHead className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Stock
                </TableHead>
                <TableHead className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Status
                </TableHead>
                <TableHead className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-gray-200 bg-white">
              {variants.map((variant, index) => {
                const isNewProduct =
                  index === 0 || variants[index - 1].productId !== variant.productId;
                const colorAttr = variant.variantAttributes.find(
                  (attr) => attr.attributeDefinition.key === 'color'
                );
                const sizeAttr = variant.variantAttributes.find(
                  (attr) =>
                    typeof attr.attributeDefinition.key === 'string' &&
                    attr.attributeDefinition.key.includes('size')
                );
                const productVariantCount = variantCountByProduct[variant.productId] || 1;

                return (
                  <TableRow
                    key={variant.id}
                    className={isNewProduct ? 'border-t-4 border-gray-200' : ''}
                  >
                    <TableCell className="px-6 py-4 text-sm align-top">
                      {variant.product ? (
                        <div className="space-y-1">
                          <Link
                            href={`/admin/products/${variant.product.id}`}
                            className="font-semibold text-indigo-600 hover:text-indigo-800"
                          >
                            {variant.product.name}
                          </Link>
                          <div className="text-xs text-gray-500">
                            {variant.product.organization?.name || '—'}
                          </div>
                          {isNewProduct && (
                            <div className="text-[11px] uppercase tracking-wide text-gray-400">
                              {productVariantCount} variant{productVariantCount !== 1 ? 's' : ''}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-sm text-gray-500">—</span>
                      )}
                    </TableCell>
                    <TableCell className="px-6 py-4 text-sm align-top">
                      <div className="font-medium text-gray-900">
                        {variant.name ||
                          `${colorAttr?.value || ''} ${sizeAttr?.value || ''}`.trim() ||
                          'Unnamed Variant'}
                      </div>
                      <div className="text-xs text-gray-500 mt-1">SKU: {variant.sku}</div>
                    </TableCell>
                    <TableCell className="px-6 py-4 text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        {variant.variantAttributes.map((attr) => {
                          const isColor = attr.attributeDefinition.key === 'color';
                          const displayValue = attr.value;
                          let hexCode: string | null = null;
                          if (isColor) {
                            const colorValue = attr.attributeDefinition.attributeValues?.find(
                              (v: any) => v.value === attr.value
                            );
                            if (colorValue?.displayName) {
                              const parts = colorValue.displayName.split('|');
                              if (parts.length > 1) {
                                hexCode = parts[1];
                              }
                            }
                          }

                          return (
                            <div key={attr.id} className="flex items-center gap-1.5">
                              {isColor && hexCode && (
                                <div
                                  className="h-4 w-4 rounded border border-gray-300 flex-shrink-0"
                                  style={{ backgroundColor: hexCode }}
                                  title={hexCode}
                                />
                              )}
                              <span className="text-xs text-gray-600">
                                <span className="font-medium">{attr.attributeDefinition.name}:</span>{' '}
                                {displayValue}
                              </span>
                            </div>
                          );
                        })}
                        {variant.variantAttributes.length === 0 && (
                          <span className="text-xs text-gray-400">No attributes</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap px-6 py-4 text-sm font-mono text-gray-500">
                    {variant.sku}
                    </TableCell>
                    <TableCell className="whitespace-nowrap px-6 py-4 text-sm text-gray-900 font-medium">
                    ₹{Number(variant.price).toFixed(2)}
                      {variant.comparePrice && (
                        <div className="text-xs text-gray-500 line-through">
                          ₹{Number(variant.comparePrice).toFixed(2)}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap px-6 py-4 text-sm">
                      <div className="text-gray-900 font-medium">{variant.stockQuantity}</div>
                      {variant.reservedQuantity > 0 && (
                        <div className="text-xs text-gray-500">
                          ({variant.reservedQuantity} reserved)
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap px-6 py-4 text-sm">
                    {variant.isActive ? (
                      <span className="inline-flex rounded-full bg-green-100 px-2 py-1 text-xs font-medium text-green-800">
                        Active
                      </span>
                    ) : (
                      <span className="inline-flex rounded-full bg-gray-100 px-2 py-1 text-xs font-medium text-gray-800">
                        Inactive
                      </span>
                    )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap px-6 py-4 text-right text-sm font-medium">
                    <Link
                      href={`/admin/product-variants/${variant.id}`}
                      className="text-indigo-600 hover:text-indigo-900"
                    >
                      View
                    </Link>
                    <span className="mx-2 text-gray-300">|</span>
                    <Link
                      href={`/admin/product-variants/${variant.id}/edit`}
                      className="text-indigo-600 hover:text-indigo-900"
                    >
                      Edit
                    </Link>
                    </TableCell>
                  </TableRow>
                );
              })}
              {variants.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="py-10 text-center text-sm text-gray-500">
                    No variants found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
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
                    href={`/admin/product-variants?page=${page - 1}${resolvedSearchParams.q ? `&q=${resolvedSearchParams.q}` : ''}${statusFilter ? `&status=${statusFilter}` : ''}`}
                    className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Previous
                  </Link>
                )}
                {page < totalPages && (
                  <Link
                    href={`/admin/product-variants?page=${page + 1}${resolvedSearchParams.q ? `&q=${resolvedSearchParams.q}` : ''}${statusFilter ? `&status=${statusFilter}` : ''}`}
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

