'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useEffect, useState } from 'react';
import { CollectionFilters } from './collection-filters';
import { filterProducts, sortProducts, paginateProducts, type SortOption } from '@/lib/product-filters';
import { productService } from '@/services/product-service';
import { urlQueryService } from '@/services/url-query-service';
import type { Product } from '@/lib/parser';
import { ProductCard } from '@/components/home/ProductCard';
import { ProductGrid } from '@/components/product-grid';
import { CustomSelect } from '@/components/custom-select';
import styles from './collection-page-client/collection-page-client.module.css';

const ITEMS_PER_PAGE = 10;

interface CollectionPageClientProps {
  allProducts: Product[];
  collectionSlug: string;
}

export function CollectionPageClient({
  allProducts,
  collectionSlug,
}: CollectionPageClientProps) {
  const router = useRouter();
  const params = useSearchParams();
  const [searchFilteredProducts, setSearchFilteredProducts] = useState<Product[]>(allProducts);

  // Get search params from URL
  const page = params.get('page') || '1';
  const sort = params.get('sort') || 'name';
  const minPrice = params.get('minPrice');
  const maxPrice = params.get('maxPrice');
  const tags = params.get('tags');
  const color = params.get('color');
  const material = params.get('material');
  const design = params.get('design');
  const brand = params.get('brand');
  const category = params.get('category');
  const inStock = params.get('inStock');
  const searchQuery = params.get('q');

  const currentPage = parseInt(page, 10) || 1;

  // View mode - grid (default) or list
  const view = params.get('view') === 'list' ? 'list' : 'grid';

  // Handle search query from URL (set by header search)
  // This effect should run when search query changes OR when allProducts change
  useEffect(() => {
    // Use setTimeout to avoid synchronous setState in effect
    setTimeout(() => {
      if (searchQuery && searchQuery.trim()) {
        // Use product service for search (DRY principle)
        const filtered = productService.searchProducts(allProducts, searchQuery);
        setSearchFilteredProducts(filtered);
      } else {
        // No search query, show all products
        setSearchFilteredProducts(allProducts);
      }
    }, 0);
  }, [searchQuery, allProducts]);

  // Filter, sort, and paginate products client-side using utility functions (DRY principle)
  const { filteredProducts, totalPages, filteredCount, isValidPage } = useMemo(() => {
    let filtered: Product[] = [...searchFilteredProducts];

    // Apply filters using utility function
    filtered = filterProducts(filtered, {
      minPrice: minPrice ? parseFloat(minPrice) : undefined,
      maxPrice: maxPrice ? parseFloat(maxPrice) : undefined,
      inStock: inStock === 'true',
      tags: tags ? tags.split(',') : undefined,
      color: color ? color.split(',') : undefined,
      material: material ? material.split(',') : undefined,
      design: design ? design.split(',') : undefined,
      brand: brand || undefined,
      category: category || undefined,
    });

    // Apply sorting using utility function
    const sortOption = (sort || 'name') as SortOption;
    filtered = sortProducts(filtered, sortOption);

    // Apply pagination using utility function
    const paginationResult = paginateProducts(filtered, currentPage, ITEMS_PER_PAGE);
    const validPage = Math.max(1, Math.min(currentPage, paginationResult.totalPages));

    return {
      filteredProducts: paginationResult.products,
      totalPages: paginationResult.totalPages,
      filteredCount: paginationResult.total,
      isValidPage: currentPage === validPage && paginationResult.products.length > 0,
    };
  }, [searchFilteredProducts, minPrice, maxPrice, inStock, tags, color, material, design, brand, category, sort, currentPage]);

  // Use URL query service for building query strings (DRY principle)
  const buildQueryString = (updates: Record<string, string | null>) => {
    return urlQueryService.buildQueryString(params, updates, true);
  };

  const handlePageChange = (newPage: number) => {
    const queryString = buildQueryString({ page: newPage.toString() });
    router.push(`/products?category=${collectionSlug}&${queryString}`);
  };

  const handleViewChange = (newView: 'grid' | 'list') => {
    const queryString = buildQueryString({
      view: newView === 'grid' ? null : newView,
    });
    router.push(`/products?category=${collectionSlug}&${queryString}`);
  };

  // Build a simple object of active filters for chips display
  const activeFilters: { key: string; label: string; value: string }[] = [];
  if (minPrice) activeFilters.push({ key: 'minPrice', label: 'Min Price', value: minPrice });
  if (maxPrice) activeFilters.push({ key: 'maxPrice', label: 'Max Price', value: maxPrice });
  if (inStock === 'true') activeFilters.push({ key: 'inStock', label: 'In Stock', value: 'Yes' });
  if (category) activeFilters.push({ key: 'category', label: 'Category', value: category });
  if (brand) activeFilters.push({ key: 'brand', label: 'Brand', value: brand });
  if (tags) activeFilters.push({ key: 'tags', label: 'Tags', value: tags.split(',').join(', ') });
  if (color) activeFilters.push({ key: 'color', label: 'Color', value: color.split(',').join(', ') });
  if (material) activeFilters.push({ key: 'material', label: 'Material', value: material.split(',').join(', ') });
  if (design) activeFilters.push({ key: 'design', label: 'Design', value: design.split(',').join(', ') });

  const clearFilter = (key: string) => {
    const queryString = buildQueryString({ [key]: null, page: '1' });
    router.push(`/products?category=${collectionSlug}&${queryString}`);
  };

  const clearAllFilters = () => {
    const queryString = buildQueryString({
      minPrice: null,
      maxPrice: null,
      inStock: null,
      tags: null,
      color: null,
      material: null,
      design: null,
      brand: null,
      category: null,
      page: '1',
    });
    router.push(`/products?category=${collectionSlug}&${queryString}`);
  };

  // Redirect to page 1 if current page is invalid
  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      const newParams = new URLSearchParams(params.toString());
      newParams.set('page', '1');
      router.replace(`/products?category=${collectionSlug}&${newParams.toString()}`);
    }
  }, [currentPage, totalPages, collectionSlug, router, params]);

  return (
    <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 w-full">
      {/* Left Sidebar - Filters */}
      <aside className="w-full lg:w-64 xl:w-80 flex-shrink-0">
        <div className={styles.filtersContainer}>
          <CollectionFilters
            products={allProducts}
            filterState={{
              sort: sort || undefined,
              minPrice: minPrice || undefined,
              maxPrice: maxPrice || undefined,
              tags: tags || undefined,
              color: color || undefined,
              material: material || undefined,
              design: design || undefined,
              brand: brand || undefined,
              // Only use category from URL params, not the current collection slug
              // (since we're already on that collection page)
              category: category || undefined,
              inStock: inStock || undefined,
            }}
            onFilterUpdate={(updates) => {
              const queryString = buildQueryString(updates);
              router.push(`/products?category=${collectionSlug}&${queryString}`);
            }}
            currentCollectionSlug={collectionSlug}
            onCategoryNavigate={(categorySlug) => {
              // Navigate to the selected collection, preserving other filters
              const queryString = buildQueryString({ category: null }); // Remove category from URL since we're navigating
              router.push(`/products?category=${categorySlug}&${queryString}`);
            }}
            showAsButton={true}
            buttonLabel="Show Filters"
            buttonLabelOpen="Hide Filters"
          />
        </div>
      </aside>

      {/* Right Side - Products and Pagination */}
      <div className="flex-1 min-w-0 overflow-visible">
        {/* Results header */}
        <div className="mb-4 sm:mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm sm:text-base font-medium">
              Showing{' '}
              <span className="font-bold text-primary">
                {filteredCount}
              </span>{' '}
              {filteredCount === 1 ? 'product' : 'products'}
            </p>
            {searchQuery && searchQuery.trim() && (
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                Search for <span className="font-semibold">“{searchQuery}”</span>
              </p>
            )}
          </div>
          {/* Sort + view toggle (desktop) */}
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
            {/* Simple sort select synced with URL sort param */}
            <CustomSelect
              options={[
                { value: 'name', label: 'Recommended' },
                { value: 'price-low', label: 'Price: Low to High' },
                { value: 'price-high', label: 'Price: High to Low' }
              ]}
              value={sort || 'name'}
              onChange={(value) => {
                const newSort = value || 'name';
                const queryString = buildQueryString({
                  sort: newSort === 'name' ? null : newSort,
                  page: '1',
                });
                router.push(`/products?category=${collectionSlug}&${queryString}`);
              }}
              placeholder="Sort by"
              className="h-9 min-w-[160px]"
            />
          </div>
        </div>

        {/* Active filters chips */}
        {activeFilters.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {activeFilters.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => clearFilter(f.key)}
                className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1 text-xs sm:text-sm text-foreground hover:bg-muted transition-colors"
              >
                <span className="font-medium">{f.label}:</span>
                <span>{f.value}</span>
                <span className="text-muted-foreground text-xs">✕</span>
              </button>
            ))}
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-xs sm:text-sm font-medium text-primary hover:underline ml-1"
            >
              Clear all
            </button>
          </div>
        )}

        {/* Products */}
        {!isValidPage ? (
          <div className="text-center py-16">
            <div className="max-w-md mx-auto">
              <p className="text-xl font-semibold mb-2">No Data Found</p>
              <p className="text-muted-foreground mb-6">
                {currentPage > totalPages 
                  ? `Page ${currentPage} does not exist. This collection has ${totalPages} ${totalPages === 1 ? 'page' : 'pages'}.`
                  : filteredCount === 0
                  ? 'No products match your current filters. Try adjusting your search criteria.'
                  : 'No products found on this page.'}
              </p>
              {currentPage > totalPages && totalPages > 0 && (
                <button
                  onClick={() => handlePageChange(1)}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded hover:bg-primary/90 transition-colors"
                >
                  Go to First Page
                </button>
              )}
            </div>
          </div>
        ) : filteredProducts.length > 0 ? (
          <>
            {/* Grid / list layout */}
            {view === 'grid' ? (
              <div className="mb-6 sm:mb-8">
                <ProductGrid
                  products={filteredProducts.map((product) => {
                    const firstImage =
                      Array.isArray(product.images) && product.images.length > 0
                        ? product.images[0]
                        : null;

                    return {
                      id: product.id,
                      name: product.name,
                      slug: product.slug,
                      short_description: product.description,
                      image: firstImage
                        ? {
                            s3_key: firstImage,
                          }
                        : null,
                      price_min: product.price,
                      price_max: product.price,
                      currency: 'INR',
                      compare_price: product.compareAtPrice ?? null,
                      rating:
                        typeof (product as any).rating === 'number'
                          ? {
                              average: (product as any).rating,
                              count: (product as any).reviewCount ?? 0,
                            }
                          : undefined,
                      in_stock: product.inStock,
                      category: product.collection
                        ? {
                            name: product.collection,
                            slug: product.collection,
                          }
                        : undefined,
                      brand: product.brand
                        ? {
                            name: product.brand,
                          }
                        : null,
                    };
                  })}
                  columns={4}
                />
              </div>
            ) : (
              <div className="space-y-4 sm:space-y-6 mb-6 sm:mb-8">
                {filteredProducts.map((product) => {
                  const image =
                    Array.isArray(product.images) && product.images.length > 0
                      ? product.images[0]
                      : null;

                  return (
                    <div
                      key={product.id}
                      className="flex flex-col sm:flex-row gap-4 sm:gap-6 p-4 sm:p-6 border rounded-lg hover:border-primary/50 hover:shadow-md transition-all duration-200 bg-card"
                    >
                      <div className="w-full sm:w-48 md:w-56 lg:w-64 flex-shrink-0">
                        <ProductCard
                          id={product.id}
                          name={product.name}
                          slug={product.slug}
                          price={product.price}
                          compareAtPrice={product.compareAtPrice ?? null}
                          image={image}
                          inStock={product.inStock}
                          stockStatus={(product as any).stock_status}
                          className="h-full"
                        />
                      </div>
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div className="mb-3 sm:mb-4">
                          <h3 className="text-base sm:text-lg md:text-xl font-semibold mb-2 sm:mb-3 line-clamp-2">
                            {product.name}
                          </h3>
                          {product.description && (
                            <p className="text-sm sm:text-base text-muted-foreground line-clamp-3">
                              {product.description}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-muted-foreground">
                          {product.brand && <span>Brand: {product.brand}</span>}
                          {product.material &&
                            (Array.isArray(product.material)
                              ? product.material.length > 0
                              : product.material) && (
                              <span>
                                Material:{' '}
                                {Array.isArray(product.material)
                                  ? product.material.join(', ')
                                  : product.material}
                              </span>
                            )}
                          {product.tags && product.tags.length > 0 && (
                            <span>Tags: {product.tags.slice(0, 3).join(', ')}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex flex-wrap justify-center items-center gap-2 sm:gap-4">
              {currentPage > 1 && (
                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  className="px-3 sm:px-4 py-2 text-sm sm:text-base border rounded hover:bg-muted transition-colors"
                >
                  Previous
                </button>
              )}
              <span className="px-3 sm:px-4 py-2 text-sm sm:text-base">
                Page {currentPage} of {totalPages}
              </span>
              {currentPage < totalPages && (
                <button
                  onClick={() => handlePageChange(currentPage + 1)}
                  className="px-3 sm:px-4 py-2 text-sm sm:text-base border rounded hover:bg-muted transition-colors"
                >
                  Next
                </button>
              )}
            </div>
          )}
        </>
      ) : (
        <div className="text-center py-12">
          <p className="text-muted-foreground text-lg">No products found. Try adjusting your filters.</p>
        </div>
      )}
      </div>
    </div>
  );
}
