/**
 * API Client Utilities
 * Centralized API calls with error handling and type safety
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_APP_URL || '';

export interface ApiResponse<T> {
  data?: T;
  error?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/**
 * Fetch products with filters
 */
export async function fetchProducts(params: {
  q?: string;
  category?: string;
  filters?: Record<string, any>;
  page?: number;
  limit?: number;
  sort?: string;
}): Promise<ApiResponse<any>> {
  try {
    const searchParams = new URLSearchParams();
    
    if (params.q) searchParams.set('q', params.q);
    if (params.category) searchParams.set('category', params.category);
    if (params.page) searchParams.set('page', params.page.toString());
    if (params.limit) searchParams.set('limit', params.limit.toString());
    if (params.sort) searchParams.set('sort', params.sort);
    if (params.filters) {
      searchParams.set('filters', JSON.stringify(params.filters));
    }

    const response = await fetch(`${API_BASE_URL}/api/products?${searchParams.toString()}`);
    
    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }

    const data = await response.json();
    return { data };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : 'Failed to fetch products'
    };
  }
}

/**
 * Fetch product detail
 */
export async function fetchProductDetail(productId: string): Promise<ApiResponse<any>> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/products/${productId}`);
    
    if (!response.ok) {
      if (response.status === 404) {
        return { error: 'Product not found' };
      }
      throw new Error(`API error: ${response.statusText}`);
    }

    const data = await response.json();
    return { data };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : 'Failed to fetch product'
    };
  }
}

/**
 * Fetch search suggestions
 */
export async function fetchSearchSuggestions(
  query: string,
  limit: number = 10
): Promise<ApiResponse<any>> {
  try {
    if (query.length < 2) {
      return { data: { suggestions: [], categories: [], brands: [] } };
    }

    const response = await fetch(
      `${API_BASE_URL}/api/products/search/suggestions?q=${encodeURIComponent(query)}&limit=${limit}`
    );
    
    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }

    const data = await response.json();
    return { data };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : 'Failed to fetch suggestions'
    };
  }
}

/**
 * Fetch related products
 */
export async function fetchRelatedProducts(
  productId: string,
  limit: number = 8
): Promise<ApiResponse<any>> {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/products/${productId}/related?limit=${limit}`
    );
    
    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }

    const data = await response.json();
    return { data };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : 'Failed to fetch related products'
    };
  }
}

/**
 * Fetch quick view data
 */
export async function fetchQuickView(productId: string): Promise<ApiResponse<any>> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/products/${productId}/quick-view`);
    
    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }

    const data = await response.json();
    return { data };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : 'Failed to fetch quick view'
    };
  }
}

/**
 * Fetch filter metadata
 */
export async function fetchFilters(category?: string): Promise<ApiResponse<any>> {
  try {
    const searchParams = new URLSearchParams();
    if (category) searchParams.set('category', category);

    const response = await fetch(`${API_BASE_URL}/api/filters?${searchParams.toString()}`);
    
    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }

    const data = await response.json();
    return { data };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : 'Failed to fetch filters'
    };
  }
}


