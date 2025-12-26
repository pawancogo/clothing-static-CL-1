/**
 * Collection Service - Database-driven
 * 
 * Provides collection/category management from database
 */

import { prisma } from '@/lib/db/prisma';

export interface Collection {
  slug: string;
  title: string;
  description?: string;
  featured?: boolean;
  image?: string;
}

export interface ICollectionService {
  getAllCollections(): Promise<Collection[]>;
  getCollectionBySlug(slug: string): Promise<Collection | null>;
  getFeaturedCollections(limit?: number): Promise<Collection[]>;
  validateCollectionSlug(slug: string): Promise<boolean>;
}

/**
 * Collection service implementation
 */
export class CollectionService implements ICollectionService {
  /**
   * Get all collections (categories) from database
   */
  async getAllCollections(): Promise<Collection[]> {
    const clothingProductType = await prisma.productType.findFirst({
      where: { key: 'clothing' },
    });

    if (!clothingProductType) {
      return [];
    }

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
    });

    return categories.map(cat => ({
      slug: cat.slug,
      title: cat.name,
      description: cat.description || undefined,
      featured: false,
      image: '',
    }));
  }

  /**
   * Get a collection by slug
   */
  async getCollectionBySlug(slug: string): Promise<Collection | null> {
    const clothingProductType = await prisma.productType.findFirst({
      where: { key: 'clothing' },
    });

    if (!clothingProductType) {
      return null;
    }

    const category = await prisma.category.findFirst({
      where: {
        productTypeId: clothingProductType.id,
        slug,
        isActive: true,
        deletedAt: null,
      },
      select: {
        slug: true,
        name: true,
        description: true,
      },
    });

    if (!category) {
      return null;
    }

    return {
      slug: category.slug,
      title: category.name,
      description: category.description || undefined,
      featured: false,
      image: '',
    };
  }

  /**
   * Get featured collections with optional limit
   */
  async getFeaturedCollections(limit?: number): Promise<Collection[]> {
    const allCollections = await this.getAllCollections();
    // For now, return top collections by order
    // Can be enhanced with a featured flag in the database later
    const featured = allCollections.slice(0, limit || allCollections.length);
    return featured;
  }

  /**
   * Validate if a collection slug exists
   */
  async validateCollectionSlug(slug: string): Promise<boolean> {
    const collection = await this.getCollectionBySlug(slug);
    return collection !== null;
  }
}

/**
 * Singleton instance of collection service
 */
export const collectionService = new CollectionService();
