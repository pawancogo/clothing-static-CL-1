import { prisma } from "@/lib/db/prisma";
import { ProductTypeForm } from "@/components/admin/ProductTypeForm";
import { notFound } from "next/navigation";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function EditProductTypePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;
  const productType = await prisma.productType.findUnique({
    where: { id: resolvedParams.id },
  });

  if (!productType) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Edit Product Type</h1>
        <p className="mt-1 text-sm text-gray-500">
          Update product type details
        </p>
      </div>
      <ProductTypeForm productType={productType} />
    </div>
  );
}

