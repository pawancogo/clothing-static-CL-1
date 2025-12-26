import { prisma } from "@/lib/db/prisma";
import { requireSupplierSession } from "@/lib/auth/supplier-session";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InventoryStockForm } from "@/components/supplier/InventoryStockForm";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function InventoryEditPage({
  params,
}: {
  params: Promise<{ variantId: string }>;
}) {
  const payload = await requireSupplierSession("/supplier/inventory");
  const { variantId } = await params;

  const variant = await prisma.productVariant.findFirst({
    where: {
      id: variantId,
      product: {
        organizationId: payload.organizationId,
      },
    },
    select: {
      id: true,
      name: true,
      sku: true,
      stockQuantity: true,
      reservedQuantity: true,
      isActive: true,
      product: {
        select: {
          id: true,
          name: true,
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
        <Link href="/supplier/inventory">
          <Button variant="outline">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Inventory
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section>
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
          Inventory Management
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-gray-900">Adjust Stock</h1>
        <p className="mt-1 text-sm text-gray-600">
          Update available quantity for <span className="font-semibold">{variant.product.name}</span>
        </p>
      </section>

      <InventoryStockForm
        variantId={variant.id}
        productName={variant.product.name}
        variantName={variant.name}
        sku={variant.sku}
        stockQuantity={variant.stockQuantity}
        reservedQuantity={variant.reservedQuantity}
        isActive={variant.isActive}
      />
    </div>
  );
}

