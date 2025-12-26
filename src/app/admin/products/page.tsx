import { prisma } from "@/lib/db/prisma";
import Link from "next/link";
import { Suspense } from "react";
import { CommonFilters } from "@/components/admin/CommonFilters";
import { ProductsTable } from "@/components/admin/ProductsTable";
import { SupplierFilterControls } from "@/components/admin/SupplierFilterControls";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

type SearchParams = {
  q?: string;
  status?: string;
  org?: string;
  category?: string;
  isActive?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: string;
  perPage?: string;
};

const PER_PAGE_OPTIONS = [10, 15, 25, 50, 100];

export default async function AdminProductsPage({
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
  const orgFilter = resolvedSearchParams.org;
  const categoryFilter = resolvedSearchParams.category;
  const isActiveFilter = resolvedSearchParams.isActive;
  const dateFrom = resolvedSearchParams.dateFrom;
  const dateTo = resolvedSearchParams.dateTo;

  const where: any = {
    deletedAt: null,
  };

  if (searchQuery) {
    where.OR = [
      { name: { contains: searchQuery, mode: "insensitive" } },
      { slug: { contains: searchQuery, mode: "insensitive" } },
      { sku: { contains: searchQuery, mode: "insensitive" } },
    ];
  }

  if (statusFilter) {
    where.status = statusFilter;
  }

  if (orgFilter) {
    where.organizationId = orgFilter;
  }

  if (categoryFilter) {
    where.categoryId = categoryFilter;
  }

  if (isActiveFilter === "true") {
    where.isActive = true;
  } else if (isActiveFilter === "false") {
    where.isActive = false;
  }

  if (dateFrom || dateTo) {
    where.createdAt = {};
    if (dateFrom) {
      where.createdAt.gte = new Date(dateFrom);
    }
    if (dateTo) {
      const end = new Date(dateTo);
      end.setHours(23, 59, 59, 999);
      where.createdAt.lte = end;
    }
  }

  const totalPromise = prisma.product.count({ where });
  const organizationsPromise = prisma.organization.findMany({
    where: { deletedAt: null },
    select: { id: true, name: true, slug: true },
    orderBy: { name: "asc" },
  });
  const categoriesPromise = prisma.category.findMany({
    where: { deletedAt: null, isActive: true },
    select: { id: true, name: true, slug: true },
    orderBy: { name: "asc" },
  });

  const [total, organizations, categories] = await Promise.all([
    totalPromise,
    organizationsPromise,
    categoriesPromise,
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(requestedPage, totalPages);
  const skip = (currentPage - 1) * pageSize;

  const products = await prisma.product.findMany({
    where,
    include: {
      organization: true,
      category: true,
      brand: true,
      _count: {
        select: {
          variants: true,
          images: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: pageSize,
    skip,
  });

  const statusOptions = [
    { value: "DRAFT", label: "Draft" },
    { value: "PENDING_APPROVAL", label: "Pending Approval" },
    { value: "APPROVED", label: "Approved" },
    { value: "REJECTED", label: "Rejected" },
    { value: "ARCHIVED", label: "Archived" },
  ];

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
            Catalog
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-gray-900">
            Products
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Manage product catalog and approvals.
          </p>
        </div>
        <Link
          href="/admin/products/new"
          className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-500"
        >
          + Add Product
        </Link>
      </header>

      <section className="rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="p-6">
            <CommonFilters
              total={total}
              searchPlaceholder="Search by name, slug, or SKU"
              statusOptions={statusOptions}
              statusLabel="Status"
              showStatusFilter={true}
              secondaryOptions={[
                { value: "true", label: "Active" },
                { value: "false", label: "Inactive" },
              ]}
              secondaryLabel="Active Status"
              showSecondaryFilter={true}
              secondaryParamName="isActive"
              showDateRange
              savedFiltersKey="admin-products"
            resultsPerPage={pageSize}
          >
              <SupplierFilterControls
                suppliers={organizations.map((org) => ({
                  id: org.id,
                  name: org.name,
                }))}
                initialSupplierId={orgFilter}
                basePath="/admin/products"
                preserveParams={{
                  q: resolvedSearchParams.q,
                  status: resolvedSearchParams.status,
                  category: resolvedSearchParams.category,
                  isActive: resolvedSearchParams.isActive,
                  dateFrom: resolvedSearchParams.dateFrom,
                  dateTo: resolvedSearchParams.dateTo,
                  perPage: resolvedSearchParams.perPage,
                }}
                label="Supplier"
                wrap={false}
                className="flex flex-col gap-1"
              />
            </CommonFilters>
        </div>
        <Suspense
          fallback={
            <div className="px-6 py-10 text-center text-sm text-gray-500">
              Loading products...
            </div>
          }
        >
          <ProductsTable
            initialProducts={products.map((p) => ({
              id: p.id,
              name: p.name,
              slug: p.slug,
              status: p.status,
              isActive: p.isActive,
              minPrice: p.minPrice.toString(),
              maxPrice: p.maxPrice.toString(),
              createdAt: p.createdAt.toISOString(),
              organization: {
                id: p.organization.id,
                name: p.organization.name,
                slug: p.organization.slug,
              },
              category: {
                id: p.category.id,
                name: p.category.name,
              },
              brand: p.brand
                ? {
                    id: p.brand.id,
                    name: p.brand.name,
                  }
                : null,
              _count: {
                variants: p._count.variants,
                images: p._count.images,
              },
            }))}
            total={total}
            currentPage={currentPage}
            pageSize={pageSize}
            perPageOptions={PER_PAGE_OPTIONS}
          />
        </Suspense>
      </section>
    </div>
  );
}
