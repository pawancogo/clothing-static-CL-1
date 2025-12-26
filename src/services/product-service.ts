/**
 * Product Service - Business logic for products
 * 
 * Handles product filtering, sorting, and pagination logic
 * Separates business rules from data access (Repository Pattern)
 */

import { productRepository, type ProductFilters, type PaginatedProductsResult } from '@/repositories/product-repository';
import { prisma } from '@/lib/db/prisma';
import type { Product } from '@/lib/parser';

export interface ProductFilterOptions extends ProductFilters {
  color?: string[];
  material?: string[];
  design?: string[];
  brand?: string;
  searchQuery?: string;
}

export interface IProductService {
  getProductsByCollection(collectionSlug: string): Promise<Product[]>;
  getProductBySlug(slug: string): Promise<Product | null>;
  getProductById(collectionSlug: string, productId: string): Promise<Product | null>;
  getPaginatedProducts(
    collectionSlug: string,
    page: number,
    limit: number,
    filters?: ProductFilterOptions
  ): Promise<PaginatedProductsResult>;
  filterProducts(products: Product[], filters: ProductFilterOptions): Product[];
  sortProducts(products: Product[], sortBy?: string): Product[];
  searchProducts(products: Product[], query: string): Product[];
}

/**
 * Product service implementation
 */
export class ProductService implements IProductService {
  /**
   * Get all products for a collection
   */
  async getProductsByCollection(collectionSlug: string): Promise<Product[]> {
    return productRepository.getProductsByCollection(collectionSlug);
  }

  /**
   * Get a product by slug (searches across all collections)
   */
  async getProductBySlug(slug: string): Promise<Product | null> {
    const product = await prisma.product.findFirst({
      where: {
        slug,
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

    if (!product) return null;

    // Get all product images (for carousel)
    const images = await prisma.image.findMany({
      where: {
        targetType: 'product',
        targetId: product.id,
      },
      orderBy: { orderIndex: 'asc' },
    });

    const minVariant = product.variants[0];

    const imageUrls = images
      .map((image) => image.url || (image.s3Key ? `/api/images/${image.s3Key}` : null))
      .filter((url): url is string => Boolean(url));

    // Calculate stock status (server-side only)
    const { getProductStockStatus } = await import('@/lib/stock-status');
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
      description: product.description || undefined,
      // Collection slug is the category slug in the DB schema
      collection: product.category?.slug || '',
      price: minVariant ? Number(minVariant.price) : 0,
      compareAtPrice: minVariant?.comparePrice ? Number(minVariant.comparePrice) : null,
      images: imageUrls,
      inStock: (minVariant?.stockQuantity || 0) > 0,
      stockQuantity: minVariant?.stockQuantity ?? 0,
      stock_status: stockStatus, // Relative stock indicator from server
      // Defaults for optional fields expected by Product schema
      sku: undefined,
      tags: [],
      color: [],
      material: [],
      design: [],
      brand: undefined,
      featured: false,
    } as Product;
  }

  /**
   * Get a product by ID within a collection
   */
  async getProductById(collectionSlug: string, productId: string): Promise<Product | null> {
    const product = await prisma.product.findFirst({
      where: {
        id: productId,
        isActive: true,
        deletedAt: null,
        status: 'APPROVED',
        category: {
          // Ensure it belongs to the requested collection
          slug: collectionSlug,
        },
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
    });

    if (!product) return null;

    const images = await prisma.image.findMany({
      where: {
        targetType: 'product',
        targetId: product.id,
      },
      orderBy: { orderIndex: 'asc' },
    });

    const imageUrls = images
      .map((image) => image.url || (image.s3Key ? `/api/images/${image.s3Key}` : null))
      .filter((url): url is string => Boolean(url));

    const minVariant = product.variants[0];

    // Calculate stock status (server-side only)
    const { getProductStockStatus } = await import('@/lib/stock-status');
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
      description: product.description || undefined,
      collection: product.category?.slug || '',
      price: minVariant ? Number(minVariant.price) : 0,
      compareAtPrice: minVariant?.comparePrice ? Number(minVariant.comparePrice) : null,
      images: imageUrls,
      inStock: (minVariant?.stockQuantity || 0) > 0,
      stockQuantity: minVariant?.stockQuantity ?? 0,
      stock_status: stockStatus, // Relative stock indicator from server
      sku: undefined,
      tags: [],
      color: [],
      material: [],
      design: [],
      brand: undefined,
      featured: false,
    } as Product;
  }

  /**
   * Get paginated products with filters
   */
  async getPaginatedProducts(
    collectionSlug: string,
    page: number = 1,
    limit: number = 12,
    filters?: ProductFilterOptions
  ): Promise<PaginatedProductsResult> {
    // Extract repository-level filters
    const repoFilters: ProductFilters = {
      sort: filters?.sort,
      minPrice: filters?.minPrice,
      maxPrice: filters?.maxPrice,
      tags: filters?.tags,
      inStock: filters?.inStock,
    };

    // Get products from repository
    const result = await productRepository.getPaginatedProducts(
      collectionSlug,
      page,
      limit,
      repoFilters
    );

    // Apply additional client-side filters if needed
    if (filters && (filters.color || filters.material || filters.design || filters.brand || filters.searchQuery)) {
      let filtered = result.products;

      // Apply extended filters
      if (filters.color && filters.color.length > 0) {
        filtered = this.filterByArrayField(filtered, 'color', filters.color);
      }
      if (filters.material && filters.material.length > 0) {
        filtered = this.filterByArrayField(filtered, 'material', filters.material);
      }
      if (filters.design && filters.design.length > 0) {
        filtered = this.filterByArrayField(filtered, 'design', filters.design);
      }
      if (filters.brand) {
        filtered = filtered.filter(p => p.brand === filters.brand);
      }
      if (filters.searchQuery) {
        filtered = this.searchProducts(filtered, filters.searchQuery);
      }

      return {
        products: filtered,
        total: filtered.length,
        totalPages: Math.ceil(filtered.length / limit),
      };
    }

    return result;
  }

  /**
   * Filter products by various criteria
   */
  filterProducts(products: Product[], filters: ProductFilterOptions): Product[] {
    let filtered = [...products];

    // Price filters
    if (filters.minPrice !== undefined) {
      filtered = filtered.filter(p => p.price >= filters.minPrice!);
    }
    if (filters.maxPrice !== undefined) {
      filtered = filtered.filter(p => p.price <= filters.maxPrice!);
    }

    // Stock filter
    if (filters.inStock) {
      filtered = filtered.filter(p => p.inStock);
    }

    // Tags filter
    if (filters.tags && filters.tags.length > 0) {
      filtered = filtered.filter(p => 
        p.tags && p.tags.some(tag => filters.tags!.includes(tag))
      );
    }

    // Array field filters
    if (filters.color && filters.color.length > 0) {
      filtered = this.filterByArrayField(filtered, 'color', filters.color);
    }
    if (filters.material && filters.material.length > 0) {
      filtered = this.filterByArrayField(filtered, 'material', filters.material);
    }
    if (filters.design && filters.design.length > 0) {
      filtered = this.filterByArrayField(filtered, 'design', filters.design);
    }

    // Brand filter
    if (filters.brand) {
      filtered = filtered.filter(p => p.brand === filters.brand);
    }

    // Search query
    if (filters.searchQuery) {
      filtered = this.searchProducts(filtered, filters.searchQuery);
    }

    return filtered;
  }

  /**
   * Sort products
   */
  sortProducts(products: Product[], sortBy?: string): Product[] {
    const sorted = [...products];

    if (sortBy === 'price-low') {
      sorted.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-high') {
      sorted.sort((a, b) => b.price - a.price);
    } else {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    }

    return sorted;
  }

  /**
   * Search products by query string
   */
  searchProducts(products: Product[], query: string): Product[] {
    const searchQuery = query.toLowerCase().trim();
    
    return products.filter(product => {
      const searchableText = [
        product.name,
        product.description || '',
        product.slug,
        Array.isArray(product.tags) ? product.tags.join(' ') : '',
        product.brand || '',
        Array.isArray(product.material) ? product.material.join(' ') : '',
        Array.isArray(product.color) ? product.color.join(' ') : '',
        Array.isArray(product.design) ? product.design.join(' ') : '',
      ].join(' ').toLowerCase();

      return searchableText.includes(searchQuery);
    });
  }

  /**
   * Filter products by array field (color, material, design)
   */
  private filterByArrayField(
    products: Product[],
    field: 'color' | 'material' | 'design',
    values: string[]
  ): Product[] {
    return products.filter(p => {
      const fieldValue = p[field];
      if (!fieldValue) return false;

      const productValues = Array.isArray(fieldValue) 
        ? fieldValue 
        : [fieldValue];

      return productValues.some(val => values.includes(val));
    });
  }
}

/**
 * Singleton instance of product service
 */
export const productService = new ProductService();

