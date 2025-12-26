/**
 * Product Filter Utilities
 * 
 * Reusable filtering and sorting logic (DRY principle)
 */

import type { Product } from './parser';

export interface ProductFilterParams {
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  tags?: string[];
  color?: string[];
  material?: string[];
  design?: string[];
  brand?: string;
  category?: string; // Category slug for filtering
}

export type SortOption = 'name' | 'price-low' | 'price-high';

/**
 * Filter products based on criteria
 */
export function filterProducts(
  products: Product[],
  filters: ProductFilterParams
): Product[] {
  let filtered = [...products];

  if (filters.minPrice !== undefined) {
    filtered = filtered.filter(p => p.price >= filters.minPrice!);
  }

  if (filters.maxPrice !== undefined) {
    filtered = filtered.filter(p => p.price <= filters.maxPrice!);
  }

  if (filters.inStock) {
    filtered = filtered.filter(p => p.inStock);
  }

  if (filters.tags && filters.tags.length > 0) {
    filtered = filtered.filter(p => 
      p.tags && p.tags.some(tag => filters.tags!.includes(tag))
    );
  }

  if (filters.color && filters.color.length > 0) {
    filtered = filterByArrayField(filtered, 'color', filters.color);
  }

  if (filters.material && filters.material.length > 0) {
    filtered = filterByArrayField(filtered, 'material', filters.material);
  }

  if (filters.design && filters.design.length > 0) {
    filtered = filterByArrayField(filtered, 'design', filters.design);
  }

  if (filters.brand) {
    filtered = filtered.filter(p => p.brand === filters.brand);
  }

  if (filters.category) {
    filtered = filtered.filter(p => {
      // Check if product's collection matches the category
      // Also check if it's in a subcategory of the selected category
      const productCollection = p.collection || '';
      return productCollection === filters.category || 
             productCollection.startsWith(`${filters.category}-`);
    });
  }

  return filtered;
}

/**
 * Sort products
 */
export function sortProducts(products: Product[], sortBy: SortOption = 'name'): Product[] {
  const sorted = [...products];

  switch (sortBy) {
    case 'price-low':
      sorted.sort((a, b) => a.price - b.price);
      break;
    case 'price-high':
      sorted.sort((a, b) => b.price - a.price);
      break;
    case 'name':
    default:
      sorted.sort((a, b) => a.name.localeCompare(b.name));
      break;
  }

  return sorted;
}

/**
 * Paginate products
 */
export function paginateProducts(
  products: Product[],
  page: number,
  limit: number
): { products: Product[]; total: number; totalPages: number } {
  const total = products.length;
  const totalPages = Math.ceil(total / limit);
  const startIndex = (page - 1) * limit;
  const endIndex = startIndex + limit;
  const paginated = products.slice(startIndex, endIndex);

  return {
    products: paginated,
    total,
    totalPages,
  };
}

/**
 * Filter products by array field (color, material, design)
 */
function filterByArrayField(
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

