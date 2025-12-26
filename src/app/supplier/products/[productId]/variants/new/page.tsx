import { prisma } from "@/lib/db/prisma";
import { requireSupplierSession } from "@/lib/auth/supplier-session";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VariantForm } from "@/components/supplier/VariantForm";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function NewVariantPage({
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
      categoryId: true,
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

  return (
    <div className="space-y-8">
      <section>
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
          Product Variants
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-gray-900">Add Variant</h1>
        <p className="mt-1 text-sm text-gray-600">
          Create a purchasable variant for <span className="font-semibold">{product.name}</span>.
        </p>
      </section>

      <VariantForm productId={product.id} categoryId={product.categoryId} />
    </div>
  );
}

