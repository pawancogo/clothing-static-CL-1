import { prisma } from "@/lib/db/prisma";
import { requireSupplierSession } from "@/lib/auth/supplier-session";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VariantForm } from "@/components/supplier/VariantForm";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function EditVariantPage({
  params,
}: {
  params: Promise<{ productId: string; variantId: string }>;
}) {
  const payload = await requireSupplierSession("/supplier/products");
  const { productId, variantId } = await params;

  const variant = await prisma.productVariant.findFirst({
    where: {
      id: variantId,
      product: {
        id: productId,
        organizationId: payload.organizationId,
      },
    },
    include: {
      variantAttributes: {
        select: {
          attributeDefinitionId: true,
          value: true,
        },
      },
      images: {
        orderBy: [{ isPrimary: 'desc' }, { order: 'asc' }],
      },
      product: {
        select: {
          id: true,
          name: true,
          categoryId: true,
        },
      },
    },
  });

  if (!variant) {
    return (
      <div className="space-y-8">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
          <p className="text-sm font-medium text-red-800">Variant not found</p>
        </div>
        <Link href={`/supplier/products/${productId}/variants`}>
          <Button variant="outline">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Variants
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section>
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
          Product Variants
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-gray-900">Edit Variant</h1>
        <p className="mt-1 text-sm text-gray-600">
          Updating variant for <span className="font-semibold">{variant.product.name}</span>
        </p>
      </section>

      <VariantForm
        productId={variant.product.id}
        categoryId={variant.product.categoryId}
        mode="edit"
        variant={{
          id: variant.id,
          name: variant.name,
          sku: variant.sku,
          price: Number(variant.price),
          comparePrice: variant.comparePrice ? Number(variant.comparePrice) : null,
          stockQuantity: variant.stockQuantity,
          weight: variant.weight ? Number(variant.weight) : null,
          barcode: variant.barcode,
          isActive: variant.isActive,
          attributes: (variant.attributes as Record<string, string>) || {},
          variantAttributes: variant.variantAttributes?.map((va) => ({
            attributeDefinitionId: va.attributeDefinitionId,
            value: va.value,
          })) || [],
          images: variant.images?.map((img) => ({
            id: img.id,
            url: img.url,
            alt: img.alt,
            order: img.order,
            isPrimary: img.isPrimary,
          })) || [],
        }}
      />
    </div>
  );
}

