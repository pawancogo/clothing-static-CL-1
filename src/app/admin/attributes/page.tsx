import { prisma } from "@/lib/db/prisma";
import Link from "next/link";
import { AttributeValuesManagement } from "@/components/admin/AttributeValuesManagement";
import { AttributeFilterControls } from "@/components/admin/AttributeFilterControls";
import { redirect } from "next/navigation";

export const revalidate = 0;
export const dynamic = "force-dynamic";

type SearchParams = {
  productTypeId?: string;
  attributeId?: string;
  q?: string;
  status?: string;
};

export default async function AdminAttributesPage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams> | SearchParams;
}) {
  const resolvedSearchParams =
    searchParams instanceof Promise ? await searchParams : searchParams ?? {};

  const [productTypes, attributeOptionRecords] = await Promise.all([
    prisma.productType.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.attributeDefinition.findMany({
      select: {
        id: true,
        name: true,
        key: true,
        productTypeId: true,
        order: true,
      },
      orderBy: [{ productTypeId: "asc" }, { order: "asc" }, { name: "asc" }],
    }),
  ]);

  const attributeOptionsByType = attributeOptionRecords.reduce<
    Record<string, { id: string; name: string; key: string }[]>
  >((acc, attr) => {
    const typeKey = attr.productTypeId ?? "global";
    if (!acc[typeKey]) acc[typeKey] = [];
    acc[typeKey].push({ id: attr.id, name: attr.name, key: attr.key });
    return acc;
  }, {});

  // Ensure every product type has an entry, even if empty
  productTypes.forEach((pt) => {
    if (!attributeOptionsByType[pt.id]) {
      attributeOptionsByType[pt.id] = [];
    }
  });
  if (!attributeOptionsByType.global) {
    attributeOptionsByType.global = [];
  }

  const hasGlobalAttributes = attributeOptionsByType.global.length > 0;

  const productTypeOptions: { id: string; name: string }[] = [
    ...productTypes.map((pt) => ({ id: pt.id, name: pt.name })),
    ...(hasGlobalAttributes ? [{ id: "global", name: "Global attributes" }] : []),
  ];

  const validProductTypeIds = new Set(productTypeOptions.map((pt) => pt.id));
  let selectedProductTypeId = resolvedSearchParams.productTypeId;
  if (!selectedProductTypeId || !validProductTypeIds.has(selectedProductTypeId)) {
    selectedProductTypeId = productTypeOptions[0]?.id;
  }

  const attributesForSelection =
    (selectedProductTypeId ? attributeOptionsByType[selectedProductTypeId] : []) ?? [];

  let selectedAttributeId = resolvedSearchParams.attributeId;
  if (
    selectedAttributeId &&
    !attributesForSelection.some((attr) => attr.id === selectedAttributeId)
  ) {
    selectedAttributeId = undefined;
  }

  if (!selectedAttributeId) {
    selectedAttributeId = attributesForSelection[0]?.id;
  }

  const invalidProductTypeRequested =
    resolvedSearchParams.productTypeId &&
    resolvedSearchParams.productTypeId !== selectedProductTypeId;
  const invalidAttributeRequested =
    resolvedSearchParams.attributeId &&
    resolvedSearchParams.attributeId !== selectedAttributeId;

  if (
    (invalidProductTypeRequested || invalidAttributeRequested) &&
    selectedProductTypeId
  ) {
    const params = new URLSearchParams();
    params.set("productTypeId", selectedProductTypeId);
    if (selectedAttributeId) params.set("attributeId", selectedAttributeId);
    if (resolvedSearchParams.q) params.set("q", resolvedSearchParams.q);
    if (resolvedSearchParams.status) params.set("status", resolvedSearchParams.status);
    redirect(`/admin/attributes?${params.toString()}`);
  }

  const valueSearchQuery = resolvedSearchParams.q?.trim() || "";
  const statusFilter = resolvedSearchParams.status;

  const attributeValuesWhere: any = selectedAttributeId
    ? { attributeDefinitionId: selectedAttributeId }
    : {};

  if (valueSearchQuery) {
    attributeValuesWhere.OR = [
      { value: { contains: valueSearchQuery, mode: "insensitive" } },
      { displayName: { contains: valueSearchQuery, mode: "insensitive" } },
    ];
  }

  if (statusFilter === "active") {
    attributeValuesWhere.isActive = true;
  } else if (statusFilter === "inactive") {
    attributeValuesWhere.isActive = false;
  }

  const selectedAttribute = selectedAttributeId
    ? await prisma.attributeDefinition.findUnique({
        where: { id: selectedAttributeId },
        include: {
          productType: true,
          _count: { select: { attributeValues: true } },
          attributeValues: {
            where: attributeValuesWhere,
            orderBy: [{ order: "asc" }, { value: "asc" }],
          },
        },
      })
    : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
            Catalog Configuration
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-gray-900">Attribute Definitions</h1>
          <p className="mt-1 text-sm text-gray-600">
            Choose a product type, pick an attribute, and manage the values below. No extra
            navigation needed.
          </p>
        </div>
        <Link
          href="/admin/attributes/new"
          className="inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
        >
          <svg className="mr-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add Attribute
        </Link>
      </div>

      <AttributeFilterControls
        productTypeOptions={productTypeOptions}
        attributeOptionsByType={attributeOptionsByType}
        initialProductTypeId={selectedProductTypeId}
        initialAttributeId={selectedAttributeId}
        initialQuery={resolvedSearchParams.q}
        initialStatus={resolvedSearchParams.status}
        hasActiveFilters={
          Boolean(resolvedSearchParams.productTypeId) ||
          Boolean(resolvedSearchParams.attributeId) ||
          Boolean(resolvedSearchParams.q) ||
          Boolean(resolvedSearchParams.status)
        }
      />

      {!productTypeOptions.length && (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-8 text-center">
          <p className="text-sm text-gray-600">
            No product types or global attributes available yet. Start by creating a product type or
            adding an attribute definition.
          </p>
        </div>
      )}

      {selectedAttribute ? (
        <div className="space-y-6">
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500">
                  Selected attribute
                </p>
                <h2 className="mt-1 text-2xl font-semibold text-gray-900">{selectedAttribute.name}</h2>
                <p className="text-sm text-gray-500">
                  Key: <span className="font-mono">{selectedAttribute.key}</span> • Scope:{" "}
                  {selectedAttribute.scope} • Type: {selectedAttribute.type}
                </p>
                <p className="text-sm text-gray-500">
                  Product type: {selectedAttribute.productType?.name || "Global attribute"}
                </p>
              </div>
              <div className="flex gap-2">
                <Link
                  href={`/admin/attributes/${selectedAttribute.id}/edit`}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                >
                  Edit attribute
                </Link>
                <Link
                  href={`/admin/attributes/${selectedAttribute.id}/values`}
                  className="rounded-lg bg-indigo-50 px-4 py-2 text-sm font-medium text-indigo-700 transition hover:bg-indigo-100"
                >
                  Open full view
                </Link>
              </div>
            </div>
          </div>

          <AttributeValuesManagement
            attribute={selectedAttribute}
            searchParams={{
              q: resolvedSearchParams.q,
              status: resolvedSearchParams.status,
            }}
            totalCount={selectedAttribute._count.attributeValues}
          />
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-8 text-center">
          <p className="text-sm text-gray-600">
            No attributes available for this product type yet. Create one to start managing values.
          </p>
        </div>
      )}
    </div>
  );
}

