import { prisma } from "@/lib/db/prisma";
import { requireSupplierSession } from "@/lib/auth/supplier-session";
import { CreateProductForm } from "@/components/supplier/CreateProductForm";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function NewProductPage() {
  const payload = await requireSupplierSession("/supplier/products/new");

  // Check organization status
  const organization = await prisma.organization.findUnique({
    where: { id: payload.organizationId },
    select: {
      status: true,
      onboardingStatus: true,
    },
  });

  // Fetch categories and brands for the form
  const [categories, brands, productTypes] = await Promise.all([
    prisma.category.findMany({
      where: {
        isActive: true,
        deletedAt: null,
        productTypeId: {
          not: null,
        },
        children: {
          none: {
            deletedAt: null,
          },
        },
      },
      select: {
        id: true,
        name: true,
        slug: true,
        productTypeId: true,
        productType: {
          select: {
            id: true,
            name: true,
            description: true,
          },
        },
      },
      orderBy: { name: "asc" },
    }),
    prisma.brand.findMany({
      where: {
        isActive: true,
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        slug: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.productType.findMany({
      where: {
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        description: true,
      },
      orderBy: { name: "asc" },
    }),
  ]);

  const canCreateProducts = 
    organization?.status === "ACTIVE" && 
    organization?.onboardingStatus === "APPROVED";

  return (
    <div className="space-y-8">
      <section>
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
          Product Management
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-gray-900">Create New Product</h1>
        <p className="mt-1 text-sm text-gray-600">
          Add a new product to your catalog. Products start as drafts and require admin approval.
        </p>
      </section>

      {!canCreateProducts && (
        <div className="rounded-lg border border-yellow-200 bg-yellow-50 px-4 py-3">
          <p className="text-sm font-medium text-yellow-800">
            Your supplier account must be approved before you can create products.
          </p>
          <p className="text-xs text-yellow-700 mt-1">
            Status: {organization?.status} · Onboarding: {organization?.onboardingStatus}
          </p>
        </div>
      )}

      <CreateProductForm 
        categories={categories}
        brands={brands}
        productTypes={productTypes}
        disabled={!canCreateProducts}
      />
    </div>
  );
}

