import { prisma } from "@/lib/db/prisma";
import { AttributeForm } from "@/components/admin/AttributeForm";
import { notFound } from "next/navigation";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function EditAttributePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [attribute, productTypes] = await Promise.all([
    prisma.attributeDefinition.findUnique({
      where: { id },
      include: {
        productType: true,
        attributeValues: {
          orderBy: { order: 'asc' },
        },
      },
    }),
    prisma.productType.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  if (!attribute) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Edit Attribute Definition</h1>
        <p className="mt-1 text-sm text-gray-500">
          Update attribute definition. Changes will affect how suppliers can select values.
        </p>
      </div>

      <AttributeForm attribute={attribute} productTypes={productTypes} />
    </div>
  );
}


