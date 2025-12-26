/**
 * Collection Repository - Collection-specific data access
 */

import { dataRepository } from './data-repository';
import type { Collection } from '@/lib/parser';

export interface ICollectionRepository {
  getAllCollections(): Promise<Collection[]>;
  getCollectionBySlug(slug: string): Promise<Collection | null>;
  getFeaturedCollections(): Promise<Collection[]>;
}

/**
 * Collection repository implementation
 */
export class CollectionRepository implements ICollectionRepository {
  /**
   * Get all collections
   */
  async getAllCollections(): Promise<Collection[]> {
    const siteData = await dataRepository.getSiteData();
    const collections = siteData.collections || [];
    return collections.map((c, index) => ({
      featured: false,
      order: index,
      ...c,
    }));
  }

  /**
   * Get a collection by slug
   */
  async getCollectionBySlug(slug: string): Promise<Collection | null> {
    const collections = await this.getAllCollections();
    return collections.find(c => c.slug === slug) || null;
  }

  /**
   * Get featured collections
   */
  async getFeaturedCollections(): Promise<Collection[]> {
    const collections = await this.getAllCollections();
    return collections.filter(c => c.featured);
  }
}

/**
 * Singleton instance of collection repository
 */
export const collectionRepository = new CollectionRepository();

