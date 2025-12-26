'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { ProductGrid } from '../product-grid';
import { ProductList } from '../product-list';
import { ProductFilters } from '../product-filters';
import { CustomSelect } from '../custom-select';
import { X } from 'lucide-react';

interface Product {
  id: string;
  name: string;
  slug: string;
  description?: string;
  short_description?: string;
  image?: {
    s3_key: string;
    url?: string;
    alt_text?: string;
    thumbnail_key?: string;
    medium_key?: string;
  } | null;
  price_min: number;
  price_max: number;
  currency?: string;
  compare_price?: number | null;
  rating?: {
    average: number | null;
    count: number;
  };
  in_stock: boolean;
  category?: {
    name: string;
    slug: string;
  };
  brand?: {
    name: string;
  } | null;
}

interface FilterOption {
  key: string;
  name: string;
  values: Array<{
    value: string;
    display_name?: string;
    count?: number;
  }>;
  widget_type?: string;
  is_multi_valued?: boolean;
}

export function ProductListingClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  
  const [products, setProducts] = useState<Product[]>([]);
  const [filters, setFilters] = useState<FilterOption[]>([]);
  const [suppliers, setSuppliers] = useState<Array<{ id: string; name: string; count: number }>>([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0
  });
  const [priceRange, setPriceRange] = useState({ min: 0, max: 10000 });
  // Initialize view from URL params
  const viewParam = searchParams.get('view') === 'list' ? 'list' : 'grid';
  const [view, setView] = useState<'grid' | 'list'>(viewParam);
  const searchParamsString = searchParams.toString();
  const currentParams = useMemo(
    () => new URLSearchParams(searchParamsString),
    [searchParamsString]
  );

  // Get filters from URL params - memoized to prevent unnecessary recalculations
  const selectedFilters = useMemo(() => {
    const filters: Record<string, string[]> = {};
    currentParams.forEach((value, key) => {
      if (key.startsWith('filter_')) {
        const filterKey = key.replace('filter_', '');
        filters[filterKey] = value.split(',');
      }
    });
    // Also check for type parameter
    const type = currentParams.get('type');
    if (type) {
      filters.type = [type];
    }
    return filters;
  }, [currentParams]);

  const actualTypeFilter = selectedFilters.type?.[0] || '';
  const [pendingTypeFilter, setPendingTypeFilter] = useState(actualTypeFilter);

  useEffect(() => {
    setPendingTypeFilter(actualTypeFilter);
  }, [actualTypeFilter]);

  const uiSelectedFilters = useMemo(() => {
    if (pendingTypeFilter === actualTypeFilter) {
      return selectedFilters;
    }
    const nextFilters = { ...selectedFilters };
    if (pendingTypeFilter) {
      nextFilters.type = [pendingTypeFilter];
    } else {
      delete nextFilters.type;
    }
    return nextFilters;
  }, [selectedFilters, pendingTypeFilter, actualTypeFilter]);

  // Fetch products
  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      const paramsSnapshot = new URLSearchParams(searchParamsString);
      params.set('page', paramsSnapshot.get('page') || '1');
      params.set('limit', paramsSnapshot.get('limit') || '20');
      params.set('sort', paramsSnapshot.get('sort') || 'created_desc');

      const q = paramsSnapshot.get('q');
      if (q) params.set('q', q);

      const category = paramsSnapshot.get('category');
      if (category) params.set('category', category);

      // Build filters object directly from searchParams to avoid dependency on selectedFilters
      const filtersObj: Record<string, any> = {};
      
      // Get filters from URL params directly
      paramsSnapshot.forEach((value, key) => {
        if (key.startsWith('filter_')) {
          const filterKey = key.replace('filter_', '');
          filtersObj[filterKey] = value.split(',');
        }
      });

      const priceMin = paramsSnapshot.get('price_min');
      const priceMax = paramsSnapshot.get('price_max');
      if (priceMin) filtersObj.price_min = parseInt(priceMin);
      if (priceMax) filtersObj.price_max = parseInt(priceMax);

      // Handle in-stock filter
      const inStock = paramsSnapshot.get('in_stock');
      if (inStock === 'true') {
        filtersObj.in_stock = true;
      }

      // Handle rating filter
      const ratingMin = paramsSnapshot.get('rating_min');
      if (ratingMin) {
        const rating = parseFloat(ratingMin);
        if (!isNaN(rating) && rating > 0) {
          filtersObj.rating_min = rating;
        }
      }

      // Handle supplier filter
      const supplierIds = paramsSnapshot.get('supplier_ids');
      if (supplierIds) {
        filtersObj.supplier_ids = supplierIds.split(',').filter(id => id.trim() !== '');
      }

      // Handle product type filter (featured, trending, new, offers)
      const typeFilter = paramsSnapshot.get('type');
      if (typeFilter) {
        params.set('type', typeFilter);
      }

      if (Object.keys(filtersObj).length > 0) {
        params.set('filters', JSON.stringify(filtersObj));
      }

      const response = await fetch(`/api/products?${params.toString()}`);
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errorData.error || errorData.message || `Failed to fetch products (${response.status})`);
      }
      
      const data = await response.json();
      // Transform products to match component interface (map rating_avg/rating_count to rating object)
      const transformedProducts = (data.products || []).map((product: any) => ({
        ...product,
        rating: {
          average: product.rating_avg ?? null,
          count: product.rating_count ?? 0
        }
      }));
      setProducts(transformedProducts);
      setPagination(prev => data.pagination || prev);
    } catch (error) {
      console.error('Error fetching products:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch products';
      // Show error to user (you might want to use a toast notification here)
      setProducts([]);
      setPagination(prev => ({ ...prev, total: 0, totalPages: 0 }));
    } finally {
      setLoading(false);
    }
  }, [searchParamsString]);

  // Fetch filter metadata
  const fetchFilters = useCallback(async () => {
    try {
      const paramsSnapshot = new URLSearchParams(searchParamsString);
      const category = paramsSnapshot.get('category');
      const params = new URLSearchParams();
      if (category) params.set('category', category);
      const productType = paramsSnapshot.get('productType') || 'clothing';
      params.set('productType', productType);
      
      const response = await fetch(`/api/filters?${params.toString()}`);
      if (response.ok) {
        const data = await response.json();
        // Log filters for debugging
        if (data.filters && data.filters.length > 0) {
          console.log('Fetched filters:', data.filters.length, 'filters');
        } else {
          console.warn('No filters returned from API');
        }
        setFilters(data.filters || []);
        setSuppliers(data.suppliers || []);
        
        // Set price range from filters
        if (data.price_range) {
          setPriceRange({
            min: data.price_range.min || 0,
            max: data.price_range.max || 10000
          });
        }
      } else {
        console.error('Failed to fetch filters:', response.status, response.statusText);
      }
    } catch (error) {
      console.error('Error fetching filters:', error);
    }
  }, [searchParamsString]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    fetchFilters();
  }, [fetchFilters]);

  // Get view from URL or default to grid
  useEffect(() => {
    const paramsSnapshot = new URLSearchParams(searchParamsString);
    const viewParam = paramsSnapshot.get('view');
    if (viewParam === 'list') {
      setView('list');
    } else {
      // Default to grid if no view param or if view param is 'grid'
      setView('grid');
    }
  }, [searchParamsString]);

  const handleFilterChange = useCallback((key: string, values: string[]) => {
    console.log('handleFilterChange called:', key, values);
    const params = new URLSearchParams(searchParamsString);
    
    if (key === 'type') {
      setPendingTypeFilter(values[0] || '');
      // Type filter uses direct 'type' parameter, not 'filter_type'
      if (values.length === 0) {
        params.delete('type');
      } else {
        params.set('type', values[0]); // Only one type at a time
      }
    } else {
      if (values.length === 0) {
        params.delete(`filter_${key}`);
      } else {
        params.set(`filter_${key}`, values.join(','));
      }
    }
    
    params.set('page', '1'); // Reset to first page
    console.log('Updating URL with params:', params.toString());
    router.replace(`/products?${params.toString()}`);
  }, [searchParamsString, router, setPendingTypeFilter]);


  const handlePriceRangeChange = useCallback((min: number, max: number) => {
    const params = new URLSearchParams(searchParamsString);
    params.set('price_min', min.toString());
    params.set('price_max', max.toString());
    params.set('page', '1');
    router.replace(`/products?${params.toString()}`);
  }, [searchParamsString, router]);

  const handleSearchChange = useCallback((query: string) => {
    const params = new URLSearchParams(searchParamsString);
    if (query.trim()) {
      params.set('q', query.trim());
    } else {
      params.delete('q');
    }
    params.set('page', '1');
    router.replace(`/products?${params.toString()}`);
  }, [searchParamsString, router]);

  const handleInStockChange = useCallback((inStock: boolean) => {
    const params = new URLSearchParams(searchParamsString);
    if (inStock) {
      params.set('in_stock', 'true');
    } else {
      params.delete('in_stock');
    }
    params.set('page', '1');
    router.replace(`/products?${params.toString()}`);
  }, [searchParamsString, router]);

  const handleRatingMinChange = useCallback((rating: number) => {
    const params = new URLSearchParams(searchParamsString);
    if (rating > 0) {
      params.set('rating_min', rating.toString());
    } else {
      params.delete('rating_min');
    }
    params.set('page', '1');
    router.replace(`/products?${params.toString()}`);
  }, [searchParamsString, router]);

  const handlePageChange = (page: number) => {
    const params = new URLSearchParams(searchParamsString);
    params.set('page', page.toString());
    router.replace(`/products?${params.toString()}`);
  };

  const handleSortChange = (sort: string) => {
    const params = new URLSearchParams(searchParamsString);
    if (sort === 'created_desc') {
      params.delete('sort');
    } else {
      params.set('sort', sort);
    }
    params.set('page', '1');
    router.replace(`/products?${params.toString()}`);
  };

  const handleViewChange = (newView: 'grid' | 'list') => {
    const params = new URLSearchParams(searchParamsString);
    if (newView === 'grid') {
      // Remove view param for grid (default)
      params.delete('view');
    } else {
      // Set view param for list
      params.set('view', 'list');
    }
    router.replace(`/products?${params.toString()}`);
    // Also update state immediately for better UX
    setView(newView);
  };

  // Build active filters for chips
  const activeFilters = useMemo(() => {
    const paramsSnapshot = new URLSearchParams(searchParamsString);
    const activeFilterChips: Array<{ key: string; label: string; value: string }> = [];
    const currentFilters = selectedFilters;
    
    Object.keys(currentFilters).forEach(key => {
      if (currentFilters[key].length > 0) {
        let filterName = key.charAt(0).toUpperCase() + key.slice(1).replace(/_/g, ' ');
        
        // Map type values to readable labels
        if (key === 'type') {
          filterName = 'Product Type';
        } else {
          // Try to find filter name from filters array
          const filterOption = filters.find(f => f.key === key);
          if (filterOption) {
            filterName = filterOption.name;
          }
        }
        
        activeFilterChips.push({
          key: key === 'type' ? 'type' : `filter_${key}`,
          label: filterName,
          value: key === 'type' 
            ? currentFilters[key].map(v => {
                const typeLabels: Record<string, string> = {
                  'featured': 'Featured',
                  'trending': 'Trending',
                  'new': 'New Arrivals',
                  'offers': 'Special Offers'
                };
                return typeLabels[v] || v;
              }).join(', ')
            : currentFilters[key].join(', ')
        });
      }
    });

    const priceMin = paramsSnapshot.get('price_min');
    const priceMax = paramsSnapshot.get('price_max');
    if (priceMin || priceMax) {
      activeFilterChips.push({
        key: 'price',
        label: 'Price',
        value: `₹${priceMin || priceRange.min} - ₹${priceMax || priceRange.max}`
      });
    }

    const inStock = paramsSnapshot.get('in_stock');
    if (inStock === 'true') {
      activeFilterChips.push({
        key: 'in_stock',
        label: 'Availability',
        value: 'In Stock Only'
      });
    }

    const ratingMin = paramsSnapshot.get('rating_min');
    if (ratingMin) {
      const rating = parseFloat(ratingMin);
      if (!isNaN(rating) && rating > 0) {
        activeFilterChips.push({
          key: 'rating_min',
          label: 'Minimum Rating',
          value: `${rating}+ stars`
        });
      }
    }

    const supplierIds = paramsSnapshot.get('supplier_ids');
    if (supplierIds && suppliers.length > 0) {
      const selectedIds = supplierIds.split(',');
      const selectedNames = selectedIds
        .map(id => suppliers.find(s => s.id === id)?.name)
        .filter(Boolean)
        .join(', ');
      if (selectedNames) {
        activeFilterChips.push({
          key: 'supplier_ids',
          label: 'Supplier',
          value: selectedNames
        });
      }
    }

    return activeFilterChips;
  }, [selectedFilters, searchParamsString, filters, priceRange]);

  const clearFilter = (key: string) => {
    const params = new URLSearchParams(searchParamsString);
    if (key === 'price') {
      params.delete('price_min');
      params.delete('price_max');
    } else if (key === 'type') {
      params.delete('type');
    } else if (key === 'in_stock') {
      params.delete('in_stock');
    } else if (key === 'rating_min') {
      params.delete('rating_min');
    } else if (key === 'supplier_ids') {
      params.delete('supplier_ids');
    } else {
      params.delete(key);
    }
    params.set('page', '1');
    router.replace(`/products?${params.toString()}`);
  };

  const clearAllFilters = () => {
    const paramsSnapshot = new URLSearchParams(searchParamsString);
    // Keep category and search query, remove all filters
    const category = paramsSnapshot.get('category');
    const q = paramsSnapshot.get('q');
    const newParams = new URLSearchParams();
    if (category) newParams.set('category', category);
    if (q) newParams.set('q', q);
    newParams.set('page', '1');
    router.replace(`/products?${newParams.toString()}`);
  };

  const currentSort = currentParams.get('sort') || 'created_desc';
  const searchQuery = currentParams.get('q');
  const category = currentParams.get('category');

  if (loading && products.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto mb-4"></div>
        <p className="text-gray-600">Loading products...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 w-full">
      {/* Filters Sidebar */}
      <aside className="w-full lg:w-64 xl:w-80 flex-shrink-0">
        <div className="sticky top-4">
          <h2 className="text-lg font-semibold mb-4">Filters</h2>
          <div className="max-h-[calc(100vh-8rem)] overflow-y-auto pr-2 -mr-2 filter-scrollbar">
              <ProductFilters
              filters={filters}
              selectedFilters={uiSelectedFilters}
              onFilterChange={handleFilterChange}
              onClearAllFilters={clearAllFilters}
              priceRange={priceRange}
              onPriceRangeChange={handlePriceRangeChange}
              searchQuery={searchQuery || ''}
              onSearchChange={handleSearchChange}
              inStock={currentParams.get('in_stock') === 'true'}
              onInStockChange={handleInStockChange}
              ratingMin={currentParams.get('rating_min') ? parseFloat(currentParams.get('rating_min') || '0') : undefined}
              onRatingMinChange={handleRatingMinChange}
              suppliers={suppliers}
              selectedSupplierIds={currentParams.get('supplier_ids')?.split(',') || []}
              onSupplierChange={(supplierIds) => {
                const params = new URLSearchParams(searchParamsString);
                if (supplierIds.length > 0) {
                  params.set('supplier_ids', supplierIds.join(','));
                } else {
                  params.delete('supplier_ids');
                }
                params.set('page', '1');
                router.push(`/products?${params.toString()}`);
              }}
            />
          </div>
        </div>
      </aside>

      {/* Products Grid */}
      <main className="flex-1 min-w-0">
        {/* Results Header */}
        <div className="mb-4 sm:mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm sm:text-base font-medium">
              Showing{' '}
              <span className="font-bold text-primary">
                {pagination.total > 0 ? ((pagination.page - 1) * pagination.limit + 1) : 0}
              </span>
              {' - '}
              <span className="font-bold text-primary">
                {Math.min(pagination.page * pagination.limit, pagination.total)}
              </span>
              {' of '}
              <span className="font-bold text-primary">{pagination.total}</span>
              {' products'}
            </p>
            {searchQuery && searchQuery.trim() && (
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                Search for <span className="font-semibold">"{searchQuery}"</span>
              </p>
            )}
            {category && (
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                Category: <span className="font-semibold capitalize">{category}</span>
              </p>
            )}
          </div>
          
          {/* Sort + View Toggle */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 justify-end">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1.5 text-xs sm:text-sm">
              <span className="text-muted-foreground">View</span>
              <button
                type="button"
                onClick={() => handleViewChange('grid')}
                className={`px-2 py-1 rounded-full transition-colors ${
                  view === 'grid'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted'
                }`}
              >
                Grid
              </button>
              <button
                type="button"
                onClick={() => handleViewChange('list')}
                className={`px-2 py-1 rounded-full transition-colors ${
                  view === 'list'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted'
                }`}
              >
                List
              </button>
            </div>
            
            {/* Sort Dropdown */}
            <CustomSelect
              options={[
                { value: 'created_desc', label: 'Newest First' },
                { value: 'price_asc', label: 'Price: Low to High' },
                { value: 'price_desc', label: 'Price: High to Low' },
                { value: 'rating_desc', label: 'Highest Rated' }
              ]}
              value={currentSort}
              onChange={handleSortChange}
              placeholder="Sort by"
              className="h-9 min-w-[160px]"
            />
          </div>
        </div>

        {/* Active Filters Chips */}
        {activeFilters.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {activeFilters.map((filter) => (
              <div
                key={filter.key}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-full text-sm transition-colors"
              >
                <span className="text-gray-700">
                  <span className="font-medium">{filter.label}:</span> {filter.value}
                </span>
                <button
                  onClick={() => clearFilter(filter.key)}
                  className="ml-1 hover:bg-gray-300 rounded-full p-0.5 transition-colors"
                  aria-label={`Remove ${filter.label} filter`}
                >
                  <X className="h-3.5 w-3.5 text-gray-600" />
                </button>
              </div>
            ))}
            {activeFilters.length > 0 && (
              <button
                onClick={clearAllFilters}
                className="px-3 py-1.5 text-sm text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-full transition-colors font-medium"
              >
                Clear All
              </button>
            )}
          </div>
        )}

        {/* Products Display */}
        {products.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg mb-2">No products found</p>
            <p className="text-sm text-gray-400">
              Try adjusting your filters or search query
            </p>
          </div>
        ) : (
          <>
            {view === 'grid' ? (
              <ProductGrid 
                products={products} 
                columns={5}
              />
            ) : (
              <ProductList products={products} />
            )}

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="mt-8 flex justify-center items-center gap-2">
                <button
                  onClick={() => handlePageChange(pagination.page - 1)}
                  disabled={pagination.page === 1}
                  className="px-4 py-2 border rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
                >
                  Previous
                </button>
                <span className="px-4 py-2 text-sm text-gray-600">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <button
                  onClick={() => handlePageChange(pagination.page + 1)}
                  disabled={pagination.page >= pagination.totalPages}
                  className="px-4 py-2 border rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
