import { prisma } from "@/lib/db/prisma";
import { CategoryForm } from "@/components/admin/CategoryForm";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function NewCategoryPage() {
  const [categories, productTypes] = await Promise.all([
    prisma.category.findMany({
      where: { deletedAt: null },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        image: true,
        parentId: true,
        productTypeId: true,
        order: true,
        isActive: true,
      },
      orderBy: [{ order: 'asc' }, { name: 'asc' }],
    }),
    prisma.productType.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Create Category</h1>
        <p className="mt-1 text-sm text-gray-500">
          Create a new product category. Categories help organize products and can be hierarchical.
        </p>
      </div>

      <CategoryForm categories={categories} productTypes={productTypes} />
    </div>
  );
}


