import { prisma } from "@/lib/db/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import { 
  ArrowLeft, 
  Edit, 
  Package, 
  Image as ImageIcon, 
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge/index";
import { ProductStatusActions } from "@/components/admin/ProductStatusActions";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

async function getProduct(id: string) {
  const product = await prisma.product.findUnique({
    where: {
      id,
      deletedAt: null, // Only show non-deleted products
    },
    include: {
      category: true,
      brand: true,
      organization: {
        select: {
          id: true,
          name: true,
          slug: true,
          status: true,
          onboardingStatus: true,
        },
      },
      images: {
        orderBy: { order: 'asc' },
      },
      variants: {
        include: {
          images: true,
        },
        orderBy: { createdAt: 'asc' },
      },
      productAttributes: {
        include: {
          attributeDefinition: true,
        },
      },
      _count: {
        select: {
          orderItems: true,
          variants: true,
          images: true,
        },
      },
    },
  });

  return product;
}

export default async function AdminProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await getProduct(id);

  if (!product) {
    notFound();
  }

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { className: string; icon: any }> = {
      APPROVED: { className: "bg-green-100 text-green-800", icon: CheckCircle2 },
      PENDING_APPROVAL: { className: "bg-yellow-100 text-yellow-800", icon: Clock },
      REJECTED: { className: "bg-red-100 text-red-800", icon: XCircle },
      DRAFT: { className: "bg-gray-100 text-gray-800", icon: AlertCircle },
      ARCHIVED: { className: "bg-gray-100 text-gray-800", icon: Package },
    };

    const variant = variants[product.status] || variants.DRAFT;
    const Icon = variant.icon;

    return (
      <Badge className={variant.className}>
        <Icon className="mr-1 h-3 w-3" />
        {product.status.replace(/_/g, ' ')}
      </Badge>
    );
  };

  const formatDateTime = (date: Date) => {
    return new Intl.DateTimeFormat("en", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "numeric",
    }).format(date);
  };

  // Extract material from productAttributes (new system) or fallback to deprecated field
  const getMaterial = () => {
    if (product.productAttributes && product.productAttributes.length > 0) {
      const materialAttrs = product.productAttributes.filter(
        (attr) => attr.attributeDefinition.key === 'material' || attr.attributeDefinition.name.toLowerCase() === 'material'
      );
      if (materialAttrs.length > 0) {
        return materialAttrs.map(attr => attr.value).join(', ');
      }
    }
    // Fallback to deprecated field
    return product.material || null;
  };

  const material = getMaterial();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/products">
            <Button variant="outline" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
          </Link>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
              Product Details
            </p>
            <h1 className="mt-2 text-3xl font-semibold text-gray-900">{product.name}</h1>
            <p className="mt-1 text-sm text-gray-600">{product.slug}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {getStatusBadge(product.status)}
          <Link href={`/admin/products/${product.id}/edit`}>
            <Button>
              <Edit className="mr-2 h-4 w-4" />
              Edit
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Information */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Basic Information</h2>
            <dl className="space-y-3">
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Name</dt>
                <dd className="text-sm text-gray-900">{product.name}</dd>
              </div>
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Slug</dt>
                <dd className="text-sm text-gray-900 font-mono">{product.slug}</dd>
              </div>
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Category</dt>
                <dd className="text-sm text-gray-900">{product.category.name}</dd>
              </div>
              {product.brand && (
                <div className="flex items-start justify-between">
                  <dt className="text-sm font-medium text-gray-500">Brand</dt>
                  <dd className="text-sm text-gray-900">{product.brand.name}</dd>
                </div>
              )}
              {product.sku && (
                <div className="flex items-start justify-between">
                  <dt className="text-sm font-medium text-gray-500">SKU</dt>
                  <dd className="text-sm text-gray-900 font-mono">{product.sku}</dd>
                </div>
              )}
              {material && (
                <div className="flex items-start justify-between">
                  <dt className="text-sm font-medium text-gray-500">Material</dt>
                  <dd className="text-sm text-gray-900">{material}</dd>
                </div>
              )}
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Price Range</dt>
                <dd className="text-sm text-gray-900">
                  ₹{Number(product.minPrice).toFixed(2)} - ₹{Number(product.maxPrice).toFixed(2)}
                </dd>
              </div>
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Status</dt>
                <dd>{getStatusBadge(product.status)}</dd>
              </div>
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Active</dt>
                <dd>
                  {product.isActive ? (
                    <Badge className="bg-green-100 text-green-800">Active</Badge>
                  ) : (
                    <Badge className="bg-gray-100 text-gray-800">Inactive</Badge>
                  )}
                </dd>
              </div>
            </dl>
          </div>

          {/* Supplier Information */}
          {product.organization && (
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Supplier Information</h2>
              <dl className="space-y-3">
                <div className="flex items-start justify-between">
                  <dt className="text-sm font-medium text-gray-500">Organization</dt>
                  <dd className="text-sm text-gray-900">
                    <Link 
                      href={`/admin/organizations/${product.organization.id}`}
                      className="text-indigo-600 hover:text-indigo-500"
                    >
                      {product.organization.name}
                    </Link>
                  </dd>
                </div>
                <div className="flex items-start justify-between">
                  <dt className="text-sm font-medium text-gray-500">Slug</dt>
                  <dd className="text-sm text-gray-900 font-mono">{product.organization.slug}</dd>
                </div>
                <div className="flex items-start justify-between">
                  <dt className="text-sm font-medium text-gray-500">Status</dt>
                  <dd>
                    <Badge className={
                      product.organization.status === 'ACTIVE' 
                        ? "bg-emerald-50 text-emerald-700" 
                        : product.organization.status === 'SUSPENDED'
                        ? "bg-rose-50 text-rose-700"
                        : "bg-amber-50 text-amber-700"
                    }>
                      {product.organization.status}
                    </Badge>
                  </dd>
                </div>
                <div className="flex items-start justify-between">
                  <dt className="text-sm font-medium text-gray-500">Onboarding</dt>
                  <dd>
                    <Badge className={
                      product.organization.onboardingStatus === 'APPROVED'
                        ? "bg-emerald-50 text-emerald-700"
                        : product.organization.onboardingStatus === 'REJECTED'
                        ? "bg-rose-50 text-rose-700"
                        : "bg-amber-50 text-amber-700"
                    }>
                      {product.organization.onboardingStatus}
                    </Badge>
                  </dd>
                </div>
              </dl>
            </div>
          )}

          {/* Descriptions */}
          {(product.description || product.shortDescription) && (
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Descriptions</h2>
              {product.shortDescription && (
                <div className="mb-4">
                  <p className="text-sm font-medium text-gray-500 mb-1">Short Description</p>
                  <p className="text-sm text-gray-900">{product.shortDescription}</p>
                </div>
              )}
              {product.description && (
                <div>
                  <p className="text-sm font-medium text-gray-500 mb-1">Full Description</p>
                  <p className="text-sm text-gray-900 whitespace-pre-wrap">{product.description}</p>
                </div>
              )}
            </div>
          )}

          {/* Product Attributes */}
          {product.productAttributes && product.productAttributes.length > 0 && (
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Product Attributes</h2>
              <dl className="space-y-3">
                {Object.entries(
                  product.productAttributes.reduce((acc, attr) => {
                    const key = attr.attributeDefinition.key || attr.attributeDefinition.name;
                    if (!acc[key]) {
                      acc[key] = {
                        name: attr.attributeDefinition.name,
                        values: [],
                      };
                    }
                    acc[key].values.push(attr.value);
                    return acc;
                  }, {} as Record<string, { name: string; values: string[] }>)
                ).map(([key, { name, values }]) => (
                  <div key={key} className="flex items-start justify-between">
                    <dt className="text-sm font-medium text-gray-500">{name}</dt>
                    <dd className="text-sm text-gray-900 text-right">
                      {values.length > 1 ? (
                        <div className="flex flex-wrap gap-1 justify-end">
                          {values.map((value, idx) => (
                            <span key={idx} className="inline-block bg-gray-100 px-2 py-1 rounded">
                              {value}
                            </span>
                          ))}
                        </div>
                      ) : (
                        values[0]
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

        {/* Variants */}
        <div id="variants" className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Product Variants</h2>
            {product.variants.length === 0 ? (
              <div className="text-center py-8">
                <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-sm text-gray-500">No variants yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {product.variants.map((variant) => (
                  <div
                    key={variant.id}
                    className="flex items-center justify-between rounded-lg border border-gray-100 px-4 py-3"
                  >
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">
                        {variant.name || variant.sku || 'Unnamed Variant'}
                      </p>
                      <div className="mt-1 flex items-center gap-4 text-xs text-gray-500">
                        <span>SKU: {variant.sku || 'N/A'}</span>
                        <span>Price: ₹{Number(variant.price).toFixed(2)}</span>
                        {variant.comparePrice && (
                          <span className="line-through">₹{Number(variant.comparePrice).toFixed(2)}</span>
                        )}
                        <span>Stock: {variant.stockQuantity}</span>
                        {variant.reservedQuantity > 0 && (
                          <span>Reserved: {variant.reservedQuantity}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {variant.isActive ? (
                        <Badge className="bg-green-100 text-green-800">Active</Badge>
                      ) : (
                        <Badge className="bg-gray-100 text-gray-800">Inactive</Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Status Actions */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Product Status</h2>
            <ProductStatusActions
              productId={product.id}
              currentStatus={product.status}
            />
          </div>

          {/* Stats */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Statistics</h2>
            <dl className="space-y-3">
              <div className="flex items-center justify-between">
                <dt className="text-sm text-gray-500">Variants</dt>
                <dd className="text-sm font-semibold text-gray-900">{product._count.variants}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-sm text-gray-500">Images</dt>
                <dd className="text-sm font-semibold text-gray-900">{product._count.images}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-sm text-gray-500">Order Items</dt>
                <dd className="text-sm font-semibold text-gray-900">{product._count.orderItems}</dd>
              </div>
              {product.rating && (
                <div className="flex items-center justify-between">
                  <dt className="text-sm text-gray-500">Rating</dt>
                  <dd className="text-sm font-semibold text-gray-900">
                    {Number(product.rating).toFixed(1)} {product.reviewCount ? `(${product.reviewCount} reviews)` : ''}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {/* Images */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Images</h2>
            {product.images.length === 0 ? (
              <div className="text-center py-8">
                <ImageIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-sm text-gray-500">No images uploaded</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {product.images.map((image) => (
                  <div key={image.id} className="relative aspect-square rounded-lg border border-gray-200 overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={image.url}
                      alt={image.alt || product.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* SEO */}
          {(product.metaTitle || product.metaDescription) && (
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">SEO</h2>
              <dl className="space-y-3">
                {product.metaTitle && (
                  <div>
                    <dt className="text-sm font-medium text-gray-500 mb-1">Meta Title</dt>
                    <dd className="text-sm text-gray-900">{product.metaTitle}</dd>
                  </div>
                )}
                {product.metaDescription && (
                  <div>
                    <dt className="text-sm font-medium text-gray-500 mb-1">Meta Description</dt>
                    <dd className="text-sm text-gray-900">{product.metaDescription}</dd>
                  </div>
                )}
              </dl>
            </div>
          )}

          {/* Timestamps */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Timestamps</h2>
            <dl className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-gray-500">Created</dt>
                <dd className="text-gray-900">{formatDateTime(product.createdAt)}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-gray-500">Updated</dt>
                <dd className="text-gray-900">{formatDateTime(product.updatedAt)}</dd>
              </div>
              {product.deletedAt && (
                <div className="flex items-center justify-between">
                  <dt className="text-gray-500">Deleted</dt>
                  <dd className="text-gray-900">{formatDateTime(product.deletedAt)}</dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}


