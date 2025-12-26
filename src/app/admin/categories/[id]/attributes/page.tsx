import { PrismaClient } from '@prisma/client';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CategoryAttributesManagement } from '@/components/admin/CategoryAttributesManagement';

const prisma = new PrismaClient();

export const dynamic = 'force-dynamic';

export default async function CategoryAttributesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [category, categoryAttributes, productTypes] = await Promise.all([
    prisma.category.findUnique({
      where: { id },
      include: {
        productType: true,
        parent: true,
      },
    }),
    prisma.categoryAttributeDefinition.findMany({
      where: { categoryId: id },
      include: {
        attributeDefinition: {
          include: {
            attributeValues: {
              where: { isActive: true },
              orderBy: { order: 'asc' },
            },
            productType: true,
          },
        },
      },
      orderBy: { order: 'asc' },
    }),
    prisma.productType.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  if (!category) {
    return (
      <div className="space-y-6">
        <div className="rounded-lg border border-red-200 bg-red-50 p-4">
          <p className="text-red-800">Category not found</p>
        </div>
        <Link href="/admin/categories">
          <Button variant="outline">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Categories
          </Button>
        </Link>
      </div>
    );
  }

  const availableAttributes = await prisma.attributeDefinition.findMany({
    where: {
      productTypeId: category.productTypeId || undefined,
    },
    include: {
      attributeValues: {
        where: { isActive: true },
        orderBy: { order: 'asc' },
      },
      productType: true,
      _count: {
        select: {
          categoryAttributes: true,
        },
      },
    },
    orderBy: [{ order: 'asc' }, { name: 'asc' }],
  });


  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/admin/categories">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Button>
            </Link>
          </div>
          <h1 className="mt-4 text-2xl font-bold text-gray-900">
            Manage Attributes: {category.name}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Configure which attributes are available for products in this category.
            {category.productType && (
              <span className="ml-2">
                Product Type: <strong>{category.productType.name}</strong>
              </span>
            )}
          </p>
        </div>
      </div>

      <CategoryAttributesManagement
        category={category}
        categoryAttributes={categoryAttributes}
        availableAttributes={availableAttributes}
        productTypes={productTypes}
      />
    </div>
  );
}

