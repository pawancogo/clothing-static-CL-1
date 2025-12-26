/**
 * Optimized Database Queries
 * These queries leverage the enterprise indexes for maximum performance
 */

import { prisma } from './prisma';

/**
 * Get products with filters (uses composite index: organizationId, categoryId, status, isActive)
 */
export async function getProductsWithFilters(params: {
  organizationId?: string;
  categoryId?: string;
  status?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
}) {
  const {
    organizationId,
    categoryId,
    status,
    isActive = true,
    page = 1,
    limit = 20,
  } = params;

  const skip = (page - 1) * limit;

  const where: any = {
    deletedAt: null,
  };

  if (organizationId) {
    where.organizationId = organizationId;
  }

  if (categoryId) {
    where.categoryId = categoryId;
  }

  if (status) {
    where.status = status;
  }

  if (isActive !== undefined) {
    where.isActive = isActive;
  }

  // This query uses: idx_products_org_cat_status_active
  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip,
      take: limit,
      orderBy: [
        { updatedAt: 'desc' },
        { createdAt: 'desc' },
      ],
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        brand: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        productAttributes: {
          include: {
            attributeDefinition: true,
          },
        },
        _count: {
          select: {
            variants: true,
            orderItems: true,
          },
        },
      },
    }),
    prisma.product.count({ where }),
  ]);

  return {
    products,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

/**
 * Get variants with filters (uses composite index: productId, isActive, stockQuantity)
 */
export async function getVariantsWithFilters(params: {
  productId: string;
  isActive?: boolean;
  inStock?: boolean;
}) {
  const { productId, isActive = true, inStock } = params;

  const where: any = {
    productId,
  };

  if (isActive !== undefined) {
    where.isActive = isActive;
  }

  if (inStock) {
    where.stockQuantity = { gt: 0 };
  }

  // This query uses: idx_variants_product_active_stock
  return prisma.productVariant.findMany({
    where,
    include: {
      images: {
        where: { isPrimary: true },
        take: 1,
      },
      variantAttributes: {
        include: {
          attributeDefinition: true,
        },
      },
    },
    orderBy: [
      { isActive: 'desc' },
      { price: 'asc' },
    ],
  });
}

/**
 * Filter products by material (uses index: attributeDefinitionId, value)
 */
export async function getProductsByMaterial(material: string, params?: {
  categoryId?: string;
  organizationId?: string;
  page?: number;
  limit?: number;
}) {
  const { categoryId, organizationId, page = 1, limit = 20 } = params || {};
  const skip = (page - 1) * limit;

  // Find material attribute definition
  const materialAttr = await prisma.attributeDefinition.findUnique({
    where: { key: 'material' },
  });

  if (!materialAttr) {
    return { products: [], pagination: { page, limit, total: 0, totalPages: 0 } };
  }

  const where: any = {
    productAttributes: {
      some: {
        attributeDefinitionId: materialAttr.id,
        value: material,
      },
    },
    isActive: true,
    deletedAt: null,
    status: 'APPROVED',
  };

  if (categoryId) {
    where.categoryId = categoryId;
  }

  if (organizationId) {
    where.organizationId = organizationId;
  }

  // This query uses: idx_product_attributes_filter
  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip,
      take: limit,
      include: {
        category: true,
        brand: true,
        productAttributes: {
          include: {
            attributeDefinition: true,
          },
        },
        _count: {
          select: { variants: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.product.count({ where }),
  ]);

  return {
    products,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

/**
 * Filter variants by design (uses index: attributeDefinitionId, value)
 */
export async function getVariantsByDesign(design: string, params?: {
  productId?: string;
  categoryId?: string;
}) {
  // Find design attribute definition
  const designAttr = await prisma.attributeDefinition.findUnique({
    where: { key: 'design' },
  });

  if (!designAttr) {
    return [];
  }

  const where: any = {
    variantAttributes: {
      some: {
        attributeDefinitionId: designAttr.id,
        value: design,
      },
    },
    isActive: true,
  };

  if (params?.productId) {
    where.productId = params.productId;
  }

  // This query uses: idx_variant_attributes_filter
  return prisma.productVariant.findMany({
    where,
    include: {
      product: {
        select: {
          id: true,
          name: true,
          categoryId: true,
        },
      },
      variantAttributes: {
        include: {
          attributeDefinition: true,
        },
      },
      images: {
        where: { isPrimary: true },
        take: 1,
      },
    },
    orderBy: { price: 'asc' },
  });
}

/**
 * Get orders with filters (uses composite index: userId, status, createdAt)
 */
export async function getOrdersWithFilters(params: {
  userId?: string;
  organizationId?: string;
  status?: string;
  page?: number;
  limit?: number;
}) {
  const {
    userId,
    organizationId,
    status,
    page = 1,
    limit = 20,
  } = params;

  const skip = (page - 1) * limit;

  const where: any = {};

  if (userId) {
    where.userId = userId;
  }

  if (organizationId) {
    where.organizationId = organizationId;
  }

  if (status) {
    where.status = status;
  }

  // This query uses: idx_orders_user_status_created or idx_orders_org_status_created
  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        organization: {
          select: {
            id: true,
            name: true,
          },
        },
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
              },
            },
            variant: {
              select: {
                id: true,
                name: true,
                sku: true,
              },
            },
          },
        },
        _count: {
          select: { items: true },
        },
      },
    }),
    prisma.order.count({ where }),
  ]);

  return {
    orders,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

