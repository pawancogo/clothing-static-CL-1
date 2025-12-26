/**
 * Site Data Service - Database-driven
 * 
 * Provides high-level access to site data from database APIs
 */

import { prisma } from '@/lib/db/prisma';

export interface SiteSettings {
  siteName?: string;
  siteDescription?: string;
  currency?: string;
  [key: string]: any;
}

export interface SiteData {
  settings: SiteSettings;
  collections: Array<{
    slug: string;
    title: string;
    description?: string;
    featured?: boolean;
    image?: string;
  }>;
}

export interface ISiteDataService {
  getSiteData(): Promise<SiteData>;
  getFeaturedProducts(limit?: number): Promise<any[]>;
}

/**
 * Site data service implementation
 */
export class SiteDataService implements ISiteDataService {
  /**
   * Get all site data from database
   */
  async getSiteData(): Promise<SiteData> {
    // Get categories as collections
    const clothingProductType = await prisma.productType.findFirst({
      where: { key: 'clothing' },
    });

    let collections: SiteData['collections'] = [];
    
    if (clothingProductType) {
      const categories = await prisma.category.findMany({
        where: {
          productTypeId: clothingProductType.id,
          parentId: null, // Top-level categories
          isActive: true,
          deletedAt: null,
        },
        select: {
          slug: true,
          name: true,
          description: true,
        },
        orderBy: { order: 'asc' },
        take: 20,
      });

      collections = categories.map(cat => ({
        slug: cat.slug,
        title: cat.name,
        description: cat.description || undefined,
        featured: false,
        image: '',
      }));
    }

    // Default settings
    const settings: SiteSettings = {
      siteName: 'Indian Clothing Store',
      siteDescription: 'Traditional & Modern Indian Clothing',
      currency: 'INR',
    };

    return {
      settings,
      collections,
    };
  }

  /**
   * Get featured products from database
   */
  async getFeaturedProducts(limit: number = 8): Promise<any[]> {
    const products = await prisma.product.findMany({
      where: {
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
          },
        },
        productStats: {
          select: {
            ratingAvg: true,
            ratingCount: true,
            reviewCount: true,
          },
        },
      },
      orderBy: [
        { updatedAt: 'desc' },
        { createdAt: 'desc' },
      ],
      take: limit * 2,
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

    // Sort by rating and take top products
    const sortedProducts = products
      .map((product) => ({
        product,
        score: (product.productStats?.ratingAvg ? Number(product.productStats.ratingAvg) : 0) * 10 + 
               (product.productStats?.reviewCount || 0) * 2,
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(({ product }) => product);

    return sortedProducts.map((product) => {
      const minVariant = product.variants[0];
      const image = imageMap.get(product.id);
      
      return {
        id: product.id,
        name: product.name,
        slug: product.slug,
        description: product.description,
        category: product.category,
        price: minVariant ? Number(minVariant.price) : 0,
        compareAtPrice: minVariant?.comparePrice ? Number(minVariant.comparePrice) : null,
        image: image?.url || (image?.s3Key ? `/api/images/${image.s3Key}` : null),
        rating: product.productStats?.ratingAvg ? Number(product.productStats.ratingAvg) : (product.rating ? Number(product.rating) : null),
        reviewCount: product.productStats?.reviewCount || 0,
        featured: true,
      };
    });
  }
}

/**
 * Singleton instance of site data service
 */
export const siteDataService = new SiteDataService();
