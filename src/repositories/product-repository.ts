/**
 * Product Repository - Database-driven
 * 
 * Handles product data retrieval from database APIs
 */

import { prisma } from '@/lib/db/prisma';

export interface ProductFilters {
  sort?: string;
  minPrice?: number;
  maxPrice?: number;
  tags?: string[];
  inStock?: boolean;
}

export interface PaginatedProductsResult {
  products: any[];
  total: number;
  totalPages: number;
}

export interface IProductRepository {
  getProductsByCollection(collectionSlug: string): Promise<any[]>;
  getPaginatedProducts(
    collectionSlug: string,
    page: number,
    limit: number,
    filters?: ProductFilters
  ): Promise<PaginatedProductsResult>;
}

/**
 * Product repository implementation
 */
export class ProductRepository implements IProductRepository {
  /**
   * Helper function to get all category IDs including parent and all children recursively
   */
  private async getAllCategoryIds(categoryId: string): Promise<string[]> {
    const categoryIds: string[] = [categoryId];
    
    // Get all child categories recursively
    const getChildren = async (parentId: string): Promise<void> => {
      const children = await prisma.category.findMany({
        where: {
          parentId,
          isActive: true,
          deletedAt: null,
        },
        select: { id: true },
      });
      
      for (const child of children) {
        categoryIds.push(child.id);
        await getChildren(child.id); // Recursively get grandchildren
      }
    };
    
    await getChildren(categoryId);
    return categoryIds;
  }

  /**
   * Get all products for a collection from database
   * Includes products from the category and all its child categories
   */
  async getProductsByCollection(collectionSlug: string): Promise<any[]> {
    const clothingProductType = await prisma.productType.findFirst({
      where: { key: 'clothing' },
    });

    if (!clothingProductType) {
      return [];
    }

    const category = await prisma.category.findFirst({
      where: {
        productTypeId: clothingProductType.id,
        slug: collectionSlug,
        isActive: true,
        deletedAt: null,
      },
    });

    if (!category) {
      return [];
    }

    // Get all category IDs (parent + all children)
    const categoryIds = await this.getAllCategoryIds(category.id);

    const products = await prisma.product.findMany({
      where: {
        categoryId: { in: categoryIds },
        isActive: true,
        deletedAt: null,
        status: 'APPROVED',
      },
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        variants: {
          where: { isActive: true },
          take: 1,
          orderBy: { price: 'asc' },
          select: {
            id: true,
            price: true,
            comparePrice: true,
            stockQuantity: true,
            reservedQuantity: true,
          },
        },
      },
      take: 1000, // Reasonable limit
    });

    // Get images
    const productIds = products.map(p => p.id);
    const images = await prisma.image.findMany({
      where: {
        targetType: 'product',
        targetId: { in: productIds },
        isPrimary: true,
      },
      orderBy: { orderIndex: 'asc' },
    });

    const imageMap = new Map(images.map(img => [img.targetId, img]));

    // Import stock status utility
    const { getProductStockStatus } = await import('@/lib/stock-status');

    return products.map((product) => {
      const minVariant = product.variants[0];
      const image = imageMap.get(product.id);
      
      const imageUrl = image?.url || (image?.s3Key ? `/api/images/${image.s3Key}` : null);
      
      // Calculate stock status (server-side only)
      const stockStatus = getProductStockStatus(
        product.variants.map(v => ({
          stockQuantity: v.stockQuantity,
          reservedQuantity: v.reservedQuantity || 0,
        }))
      );
      
      return {
        id: product.id,
        name: product.name,
        slug: product.slug,
        description: product.description,
        category: product.category,
        price: minVariant ? Number(minVariant.price) : 0,
        compareAtPrice: minVariant?.comparePrice ? Number(minVariant.comparePrice) : null,
        image: imageUrl,
        inStock: (minVariant?.stockQuantity || 0) > 0,
        stock_status: stockStatus, // Relative stock indicator from server
        featured: false,
      };
    });
  }

  /**
   * Get paginated products for a collection with filters from database
   * Includes products from the category and all its child categories
   */
  async getPaginatedProducts(
    collectionSlug: string,
    page: number = 1,
    limit: number = 12,
    filters?: ProductFilters
  ): Promise<PaginatedProductsResult> {
    const clothingProductType = await prisma.productType.findFirst({
      where: { key: 'clothing' },
    });

    if (!clothingProductType) {
      return { products: [], total: 0, totalPages: 0 };
    }

    const category = await prisma.category.findFirst({
      where: {
        productTypeId: clothingProductType.id,
        slug: collectionSlug,
        isActive: true,
        deletedAt: null,
      },
    });

    if (!category) {
      return { products: [], total: 0, totalPages: 0 };
    }

    // Get all category IDs (parent + all children)
    const categoryIds = await this.getAllCategoryIds(category.id);

    // Build where clause
    const where: any = {
      categoryId: { in: categoryIds },
      isActive: true,
      deletedAt: null,
      status: 'APPROVED',
    };

    // Price filters
    if (filters?.minPrice || filters?.maxPrice) {
      where.variants = {
        some: {
          isActive: true,
          ...(filters.minPrice && { price: { gte: filters.minPrice } }),
          ...(filters.maxPrice && { price: { lte: filters.maxPrice } }),
        },
      };
    }

    // Stock filter
    if (filters?.inStock !== undefined) {
      where.variants = {
        ...where.variants,
        some: {
          ...where.variants?.some,
          stockQuantity: filters.inStock ? { gt: 0 } : { lte: 0 },
        },
      };
    }

    // Get total count
    const total = await prisma.product.count({ where });

    // Build orderBy
    let orderBy: any = { createdAt: 'desc' };
    if (filters?.sort) {
      switch (filters.sort) {
        case 'price_asc':
          orderBy = { minPrice: 'asc' };
          break;
        case 'price_desc':
          orderBy = { minPrice: 'desc' };
          break;
        case 'name_asc':
          orderBy = { name: 'asc' };
          break;
        case 'name_desc':
          orderBy = { name: 'desc' };
          break;
        case 'newest':
          orderBy = { createdAt: 'desc' };
          break;
        case 'oldest':
          orderBy = { createdAt: 'asc' };
          break;
        default:
          orderBy = { createdAt: 'desc' };
      }
    }

    // Fetch products with pagination
    const skip = (page - 1) * limit;
    const products = await prisma.product.findMany({
      where,
      skip,
      take: limit,
      orderBy,
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        variants: {
          where: { isActive: true },
          take: 1,
          orderBy: { price: 'asc' },
          select: {
            id: true,
            price: true,
            comparePrice: true,
            stockQuantity: true,
            reservedQuantity: true,
          },
        },
      },
    });

    // Get images
    const productIds = products.map(p => p.id);
    const images = await prisma.image.findMany({
      where: {
        targetType: 'product',
        targetId: { in: productIds },
        isPrimary: true,
      },
      orderBy: { orderIndex: 'asc' },
    });

    const imageMap = new Map(images.map(img => [img.targetId, img]));

    // Import stock status utility
    const { getProductStockStatus } = await import('@/lib/stock-status');

    const transformedProducts = products.map((product) => {
      const minVariant = product.variants[0];
      const image = imageMap.get(product.id);
      
      // Calculate stock status (server-side only)
      const stockStatus = getProductStockStatus(
        product.variants.map(v => ({
          stockQuantity: v.stockQuantity,
          reservedQuantity: v.reservedQuantity || 0,
        }))
      );
      
      return {
        id: product.id,
        name: product.name,
        slug: product.slug,
        description: product.description,
        category: product.category,
        price: minVariant ? Number(minVariant.price) : 0,
        compareAtPrice: minVariant?.comparePrice ? Number(minVariant.comparePrice) : null,
        image: image?.url || (image?.s3Key ? `/api/images/${image.s3Key}` : null),
        inStock: (minVariant?.stockQuantity || 0) > 0,
        stock_status: stockStatus, // Relative stock indicator from server
        featured: false,
      };
    });

    return {
      products: transformedProducts,
      total,
      totalPages: Math.ceil(total / limit),
    };
  }
}

/**
 * Singleton instance of product repository
 */
export const productRepository = new ProductRepository();
