/**
 * URL Query Service - Business logic for URL query string operations
 * 
 * Handles building and parsing URL query strings
 * Separates URL logic from components (Clean Architecture)
 */

export interface QueryParams {
  [key: string]: string | null | undefined;
}

export interface IUrlQueryService {
  buildQueryString(currentParams: URLSearchParams, updates: Record<string, string | null>, resetPage?: boolean): string;
  parseQueryParams(searchParams: URLSearchParams): Record<string, string | null>;
  updateQueryParam(searchParams: URLSearchParams, key: string, value: string | null): string;
}

/**
 * URL Query service implementation
 */
export class UrlQueryService implements IUrlQueryService {
  /**
   * Build query string from current params and updates
   */
  buildQueryString(
    currentParams: URLSearchParams,
    updates: Record<string, string | null>,
    resetPage: boolean = true
  ): string {
    const newParams = new URLSearchParams(currentParams.toString());

    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === '') {
        newParams.delete(key);
      } else {
        newParams.set(key, value);
      }
    });

    // Always reset to page 1 when filters change (unless explicitly set)
    if (resetPage && updates.page === undefined) {
      newParams.set('page', '1');
    }

    return newParams.toString();
  }

  /**
   * Parse query params to object
   */
  parseQueryParams(searchParams: URLSearchParams): Record<string, string | null> {
    const params: Record<string, string | null> = {};
    searchParams.forEach((value, key) => {
      params[key] = value;
    });
    return params;
  }

  /**
   * Update single query param
   */
  updateQueryParam(searchParams: URLSearchParams, key: string, value: string | null): string {
    const newParams = new URLSearchParams(searchParams.toString());
    
    if (value === null || value === '') {
      newParams.delete(key);
    } else {
      newParams.set(key, value);
    }

    return newParams.toString();
  }
}

/**
 * Singleton instance of URL query service
 */
export const urlQueryService = new UrlQueryService();

