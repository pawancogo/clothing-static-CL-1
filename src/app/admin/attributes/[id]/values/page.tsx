import { prisma } from "@/lib/db/prisma";
import { AttributeValuesManagement } from "@/components/admin/AttributeValuesManagement";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

type SearchParams = {
  q?: string;
  status?: string;
};

export default async function AttributeValuesPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<SearchParams> | SearchParams;
}) {
  const { id } = await params;
  const resolvedSearchParams = searchParams instanceof Promise 
    ? await searchParams 
    : (searchParams || {});

  const searchQuery = resolvedSearchParams.q?.trim() || "";
  const statusFilter = resolvedSearchParams.status;

  const where: any = { attributeDefinitionId: id };
  
  if (searchQuery) {
    where.OR = [
      { value: { contains: searchQuery, mode: "insensitive" } },
      { displayName: { contains: searchQuery, mode: "insensitive" } },
    ];
  }

  if (statusFilter === "active") {
    where.isActive = true;
  } else if (statusFilter === "inactive") {
    where.isActive = false;
  }

  const attribute = await prisma.attributeDefinition.findUnique({
    where: { id },
    include: {
      productType: true,
      attributeValues: {
        where,
        orderBy: [{ order: 'asc' }, { value: 'asc' }],
      },
      _count: {
        select: {
          attributeValues: true,
        },
      },
    },
  });

  if (!attribute) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link
          href="/admin/attributes"
          className="text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Manage Values: {attribute.name}</h1>
          <p className="mt-1 text-sm text-gray-500">
            Add and manage predefined values for this attribute. Suppliers can only select from these values.
          </p>
        </div>
      </div>

      <AttributeValuesManagement 
        attribute={attribute} 
        searchParams={resolvedSearchParams}
        totalCount={attribute._count.attributeValues}
      />
    </div>
  );
}

