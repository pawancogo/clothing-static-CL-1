/**
 * Data Repository - Database-driven
 * 
 * Handles data access from database APIs
 * 
 * Follows Repository Pattern for clean separation of data access
 */

import { prisma } from '@/lib/db/prisma';

export interface SiteData {
  settings: {
    siteName?: string;
    siteDescription?: string;
    currency?: string;
    [key: string]: any;
  };
  collections: Array<{
    slug: string;
    title: string;
    description?: string;
    featured?: boolean;
    image?: string;
  }>;
}

export interface IDataRepository {
  getSiteData(): Promise<SiteData>;
}

/**
 * Repository implementation that fetches from database
 */
export class DataRepository implements IDataRepository {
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

    // Default settings (can be extended with settings table later)
    const settings = {
      siteName: 'Indian Clothing Store',
      siteDescription: 'Traditional & Modern Indian Clothing',
      currency: 'INR',
    };

    return {
      settings,
      collections,
    };
  }
}

/**
 * Singleton instance of data repository
 */
export const dataRepository = new DataRepository();
