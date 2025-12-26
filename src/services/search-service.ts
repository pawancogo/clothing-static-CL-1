/**
 * Search Service - Business logic for product search
 * 
 * Handles search indexing, relevance calculation, and search operations
 * Separates search logic from UI components (Clean Architecture)
 */

import { Index } from 'flexsearch';

export interface Product {
  id: string;
  slug: string;
  name: string;
  description?: string;
  price: number;
  collection: string;
  images?: string[];
  brand?: string | string[];
  material?: string[] | string;
  tags?: string[];
  color?: string[] | string;
  design?: string[] | string;
}

export interface SearchResult {
  product: Product;
  relevance: number;
}

export interface ISearchService {
  buildIndex(products: Product[]): Index | null;
  search(index: Index | null, products: Product[], query: string, limit?: number): Product[];
  calculateRelevance(product: Product, query: string): number;
  getSearchableText(product: Product): string;
}

/**
 * Search service implementation
 */
export class SearchService implements ISearchService {
  /**
   * Build FlexSearch index from products
   */
  buildIndex(products: Product[]): Index | null {
    if (products.length === 0) return null;

    const index = new Index({
      tokenize: 'forward',
    });

    products.forEach((product, i) => {
      const searchableText = this.getSearchableText(product);
      index.add(i, searchableText.toLowerCase());
    });

    return index;
  }

  /**
   * Search products using index
   */
  search(index: Index | null, products: Product[], query: string, limit: number = 10): Product[] {
    if (!index || !query.trim()) {
      return [];
    }

    try {
      const searchQuery = query.toLowerCase().trim();
      const searchResults = index.search(searchQuery, 20) as number[];

      const matchedProducts = searchResults
        .map((i: number) => {
          if (i >= 0 && i < products.length) {
            return products[i];
          }
          return null;
        })
        .filter((p): p is Product => Boolean(p))
        .map(product => ({
          product,
          relevance: this.calculateRelevance(product, searchQuery),
        }))
        .sort((a, b) => b.relevance - a.relevance)
        .slice(0, limit)
        .map(item => item.product);

      return matchedProducts;
    } catch (error) {
      console.error('Search error:', error);
      return [];
    }
  }

  /**
   * Calculate relevance score for a product
   */
  calculateRelevance(product: Product, searchQuery: string): number {
    const query = searchQuery.toLowerCase();
    let score = 0;

    // Exact name match gets highest score
    if (product.name.toLowerCase().includes(query)) {
      score += 100;
      if (product.name.toLowerCase().startsWith(query)) score += 50;
    }

    // Brand match
    const brand = Array.isArray(product.brand) ? product.brand.join(' ') : (product.brand || '');
    if (brand.toLowerCase().includes(query)) score += 30;

    // Tags match
    if (product.tags && Array.isArray(product.tags)) {
      if (product.tags.some(tag => tag.toLowerCase().includes(query))) score += 20;
    }

    // Material/Color/Design match
    const material = Array.isArray(product.material) ? product.material.join(' ') : (product.material || '');
    const color = Array.isArray(product.color) ? product.color.join(' ') : (product.color || '');
    const design = Array.isArray(product.design) ? product.design.join(' ') : (product.design || '');
    if (material.toLowerCase().includes(query)) score += 15;
    if (color.toLowerCase().includes(query)) score += 15;
    if (design.toLowerCase().includes(query)) score += 15;

    // Description match
    if (product.description && product.description.toLowerCase().includes(query)) score += 10;

    return score;
  }

  /**
   * Get searchable text from product
   */
  getSearchableText(product: Product): string {
    const brand = Array.isArray(product.brand) ? product.brand.join(' ') : (product.brand || '');
    const material = Array.isArray(product.material) ? product.material.join(' ') : (product.material || '');
    const tags = Array.isArray(product.tags) ? product.tags.join(' ') : '';
    const color = Array.isArray(product.color) ? product.color.join(' ') : (product.color || '');
    const design = Array.isArray(product.design) ? product.design.join(' ') : (product.design || '');

    return `${product.name} ${product.description || ''} ${product.slug} ${brand} ${material} ${tags} ${color} ${design}`;
  }
}

/**
 * Singleton instance of search service
 */
export const searchService = new SearchService();

