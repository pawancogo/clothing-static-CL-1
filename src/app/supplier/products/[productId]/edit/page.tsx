import { prisma } from "@/lib/db/prisma";
import { requireSupplierSession } from "@/lib/auth/supplier-session";
import { CreateProductForm } from "@/components/supplier/CreateProductForm";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const payload = await requireSupplierSession("/supplier/products");
  const { productId } = await params;

  const product = await prisma.product.findFirst({
    where: {
      id: productId,
      organizationId: payload.organizationId,
    },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      shortDescription: true,
      categoryId: true,
      brandId: true,
      sku: true,
      productTypeId: true,
      material: true, // Include material for backward compatibility
      metaTitle: true,
      metaDescription: true,
      productAttributes: {
        include: {
          attributeDefinition: {
            select: {
              id: true,
              key: true,
              name: true,
            },
          },
        },
      },
    },
  });

  if (!product) {
    return (
      <div className="space-y-8">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
          <p className="text-sm font-medium text-red-800">Product not found</p>
        </div>
        <Link href="/supplier/products">
          <Button variant="outline">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Products
          </Button>
        </Link>
      </div>
    );
  }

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
        <h1 className="mt-2 text-3xl font-semibold text-gray-900">Edit Product</h1>
        <p className="mt-1 text-sm text-gray-600">
          Update product information. Changes may require admin review if status is pending approval.
        </p>
      </section>

      <CreateProductForm
        categories={categories}
        brands={brands}
        productTypes={productTypes}
        mode="edit"
        product={product}
        initialProductAttributes={product.productAttributes.map((pa) => ({
          attributeDefinitionId: pa.attributeDefinitionId,
          value: pa.value,
          attributeDefinition: {
            key: pa.attributeDefinition.key,
            name: pa.attributeDefinition.name,
          },
        }))}
      />
    </div>
  );
}

