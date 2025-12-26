import { prisma } from "@/lib/db/prisma";
import { AttributeForm } from "@/components/admin/AttributeForm";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function NewAttributePage() {
  const productTypes = await prisma.productType.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Create Attribute Definition</h1>
        <p className="mt-1 text-sm text-gray-500">
          Create a new attribute definition. Suppliers will only be able to select from predefined values.
        </p>
      </div>

      <AttributeForm productTypes={productTypes} />
    </div>
  );
}


