import { prisma } from "@/lib/db/prisma";
import { requireSupplierSession } from "@/lib/auth/supplier-session";
import Link from "next/link";
import { ArrowLeft, Plus, Edit3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge/index";
import { DeleteVariantButton } from "@/components/supplier/DeleteVariantButton";
import { CopyProductIdButton } from "@/components/supplier/CopyProductIdButton";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function ProductVariantsPage({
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
      variants: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          sku: true,
          price: true,
          comparePrice: true,
          stockQuantity: true,
          reservedQuantity: true,
          isActive: true,
          updatedAt: true,
          attributes: true,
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href={`/supplier/products/${product.id}`}>
            <Button variant="outline" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
          </Link>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
              Variants
            </p>
            <h1 className="mt-2 text-3xl font-semibold text-gray-900">
              {product.name}
            </h1>
            <p className="mt-1 text-sm text-gray-600">{product.slug}</p>
            <div className="mt-2">
              <CopyProductIdButton productId={product.id} variant="button" />
            </div>
          </div>
        </div>
        <Link href={`/supplier/products/${product.id}/variants/new`}>
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Add Variant
          </Button>
        </Link>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Variant
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  SKU
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Price
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Stock
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Status
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {product.variants.map((variant) => (
                <tr key={variant.id}>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    <div>
                      <p className="font-medium">
                        {variant.name || 'Untitled variant'}
                      </p>
                      {variant.attributes && Object.keys(variant.attributes).length > 0 && (
                        <p className="text-xs text-gray-500 mt-1">
                          {Object.entries(variant.attributes)
                            .map(([key, value]) => `${key}: ${value}`)
                            .join(' · ')}
                        </p>
                      )}
                      <p className="text-xs text-gray-400 mt-1">
                        Updated {new Date(variant.updatedAt).toLocaleDateString()}
                      </p>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500 font-mono">
                    {variant.sku}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    ₹{Number(variant.price).toFixed(2)}
                    {variant.comparePrice && (
                      <span className="ml-2 text-xs text-gray-500">
                        MRP ₹{Number(variant.comparePrice).toFixed(2)}
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    {variant.stockQuantity}
                    {variant.reservedQuantity > 0 && (
                      <span className="text-xs text-gray-500 ml-2">
                        ({variant.reservedQuantity} reserved)
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <Badge className={variant.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}>
                      {variant.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </td>
                  <td className="px-6 py-4 text-right text-sm font-medium">
                    <div className="flex items-center justify-end gap-2">
                      <Link href={`/supplier/products/${product.id}/variants/${variant.id}/edit`}>
                        <Button variant="ghost" size="sm" className="text-indigo-600 hover:text-indigo-900">
                          <Edit3 className="mr-2 h-4 w-4" />
                          Edit
                        </Button>
                      </Link>
                      <DeleteVariantButton
                        productId={product.id}
                        variantId={variant.id}
                        variantName={variant.name || variant.sku || 'Untitled variant'}
                        variant="icon"
                      />
                    </div>
                  </td>
                </tr>
              ))}
              {product.variants.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-gray-500">
                    No variants yet. Create your first variant to start selling.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

