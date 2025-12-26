import { prisma } from "@/lib/db/prisma";
import { CreateProductForm } from "@/components/supplier/CreateProductForm";

export const revalidate = 0;
export const dynamic = "force-dynamic";

export default async function AdminNewProductPage() {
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

  return (
    <div className="space-y-8">
      <section>
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
          Product Management
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-gray-900">Add Product</h1>
        <p className="mt-1 text-sm text-gray-600">
          Create a new product record directly from the admin workspace.
        </p>
      </section>

      <CreateProductForm
        categories={categories}
        brands={brands}
        productTypes={productTypes}
        apiBasePath="/api/admin/products"
        redirectPath="/admin/products"
        cancelPath="/admin/products"
      />
    </div>
  );
}


