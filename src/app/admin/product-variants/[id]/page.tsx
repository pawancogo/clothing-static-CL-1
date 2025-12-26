import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  Edit,
  Package,
  Layers,
  Tag,
  AlertCircle,
  ShoppingBag,
  Image as ImageIcon,
} from 'lucide-react';
import { prisma } from '@/lib/db/prisma';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge/index';

export const revalidate = 0;
export const dynamic = 'force-dynamic';

async function getVariant(id: string) {
  return prisma.productVariant.findUnique({
    where: { id },
    include: {
      product: {
        select: {
          id: true,
          name: true,
          slug: true,
          category: { select: { name: true } },
          brand: { select: { name: true } },
          organization: { select: { id: true, name: true } },
        },
      },
      images: {
        orderBy: { order: 'asc' },
      },
      variantAttributes: {
        include: {
          attributeDefinition: true,
        },
        orderBy: {
          attributeDefinition: { name: 'asc' },
        },
      },
      _count: {
        select: {
          orderItems: true,
          reviews: true,
        },
      },
    },
  });
}

const formatCurrency = (value: any, currency: string) => {
  if (value === null || value === undefined) {
    return '—';
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value));
};

const formatDate = (date?: Date | null) => {
  if (!date) return '—';
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
  }).format(date);
};

export default async function AdminProductVariantDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const variant = await getVariant(id);

  if (!variant) {
    notFound();
  }

  const currency = variant.currency || 'INR';
  const attributeSummary =
    variant.variantAttributes
      .map((attr) => `${attr.attributeDefinition.name}: ${attr.value}`)
      .join(' / ') || 'Variant';

  const variantTitle = variant.name || attributeSummary;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-4">
          <Link href="/admin/product-variants">
            <Button variant="outline" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
          </Link>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-indigo-500">
              Variant Details
            </p>
            <h1 className="mt-2 text-2xl font-semibold text-gray-900">{variantTitle}</h1>
            <p className="mt-1 text-sm text-gray-600">SKU: {variant.sku}</p>
            <div className="mt-1 text-xs text-gray-500 flex flex-wrap gap-2">
              {variant.product?.name && (
                <Link
                  href={`/admin/products/${variant.product.id}`}
                  className="text-indigo-600 hover:text-indigo-800"
                >
                  {variant.product.name}
                </Link>
              )}
              {variant.product?.category?.name && (
                <span className="text-gray-400">• {variant.product.category.name}</span>
              )}
              {variant.product?.brand?.name && (
                <span className="text-gray-400">• {variant.product.brand.name}</span>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Badge className={variant.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-700'}>
            {variant.isActive ? 'Active' : 'Inactive'}
          </Badge>
          {variant.product && (
            <Link href={`/admin/products/${variant.product.id}`}>
              <Button variant="outline" size="sm">
                View Product
              </Button>
            </Link>
          )}
          <Link href={`/admin/product-variants/${variant.id}/edit`}>
            <Button size="sm">
              <Edit className="mr-2 h-4 w-4" />
              Edit Variant
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Package className="h-5 w-5 text-indigo-500" />
              Basic Information
            </h2>
            <dl className="space-y-4">
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Variant Name</dt>
                <dd className="text-sm text-gray-900">{variantTitle}</dd>
              </div>
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Parent Product</dt>
                <dd className="text-sm text-indigo-600">
                  {variant.product ? (
                    <Link href={`/admin/products/${variant.product.id}`} className="hover:underline">
                      {variant.product.name}
                    </Link>
                  ) : (
                    '—'
                  )}
                </dd>
              </div>
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Organization</dt>
                <dd className="text-sm text-gray-900">{variant.product?.organization?.name || '—'}</dd>
              </div>
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Created</dt>
                <dd className="text-sm text-gray-900">{formatDate(variant.createdAt)}</dd>
              </div>
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Last Updated</dt>
                <dd className="text-sm text-gray-900">{formatDate(variant.updatedAt)}</dd>
              </div>
            </dl>
          </section>

          <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Layers className="h-5 w-5 text-indigo-500" />
              Variant Attributes
            </h2>
            {variant.variantAttributes.length > 0 ? (
              <div className="space-y-3">
                {variant.variantAttributes.map((attr) => (
                  <div key={attr.id} className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-700">{attr.attributeDefinition.name}</p>
                      <p className="text-xs text-gray-500">{attr.attributeDefinition.key}</p>
                    </div>
                    <div className="text-sm font-semibold text-gray-900">{attr.value}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-3 rounded-xl border border-dashed border-gray-200 bg-gray-50 p-4 text-sm text-gray-500">
                <AlertCircle className="h-4 w-4 text-gray-400" />
                No attributes recorded for this variant.
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Tag className="h-5 w-5 text-indigo-500" />
              Pricing & Inventory
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                <p className="text-xs uppercase tracking-wide text-gray-500">Price</p>
                <p className="mt-2 text-2xl font-semibold text-gray-900">{formatCurrency(variant.price, currency)}</p>
                {variant.comparePrice && (
                  <p className="text-sm text-gray-500 line-through">
                    {formatCurrency(variant.comparePrice, currency)}
                  </p>
                )}
                {variant.basePrice && (
                  <p className="text-xs text-gray-500 mt-1">Base: {formatCurrency(variant.basePrice, currency)}</p>
                )}
                {variant.costPrice && (
                  <p className="text-xs text-gray-500 mt-1">Cost: {formatCurrency(variant.costPrice, currency)}</p>
                )}
              </div>
              <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                <p className="text-xs uppercase tracking-wide text-gray-500">Inventory</p>
                <p className="mt-2 text-2xl font-semibold text-gray-900">{variant.stockQuantity}</p>
                <p className="text-xs text-gray-500">In stock</p>
                {variant.reservedQuantity > 0 && (
                  <p className="text-xs text-gray-500 mt-1">{variant.reservedQuantity} reserved</p>
                )}
              </div>
            </div>
          </section>
        </div>

        <div className="space-y-6">
          <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <ImageIcon className="h-5 w-5 text-indigo-500" />
              Variant Images
            </h2>
            {variant.images.length > 0 ? (
              <div className="grid grid-cols-2 gap-4">
                {variant.images.map((image) => (
                  <div key={image.id} className="overflow-hidden rounded-xl border border-gray-100 bg-gray-50">
                    <div className="relative aspect-square bg-white">
                      <Image
                        src={image.url}
                        alt={image.alt || variantTitle}
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 400px"
                        className="object-cover"
                        priority={image.isPrimary}
                      />
                    </div>
                    <div className="flex items-center justify-between px-3 py-2 text-xs text-gray-600">
                      <span>{image.alt || 'Variant image'}</span>
                      {image.isPrimary && (
                        <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-medium text-indigo-700">
                          Primary
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50 p-4 text-sm text-gray-500">
                No images uploaded for this variant.
              </div>
            )}
            <Link href="/admin/variant-images" className="mt-4 inline-flex text-sm text-indigo-600 hover:text-indigo-800">
              Manage variant images
            </Link>
          </section>

          <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <ShoppingBag className="h-5 w-5 text-indigo-500" />
              Activity
            </h2>
            <dl className="space-y-4">
              <div className="flex items-center justify-between text-sm">
                <dt className="text-gray-500">Orders containing this variant</dt>
                <dd className="font-semibold text-gray-900">{variant._count.orderItems}</dd>
              </div>
              <div className="flex items-center justify-between text-sm">
                <dt className="text-gray-500">Reviews</dt>
                <dd className="font-semibold text-gray-900">{variant._count.reviews}</dd>
              </div>
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}
