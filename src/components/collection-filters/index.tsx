'use client';

import { useState, useEffect } from 'react';
import { CustomSelect } from '@/components/custom-select';
import { filterProducts } from '@/lib/product-filters';
import type { Product } from '@/lib/parser';

export interface FilterState {
  sort?: string;
  minPrice?: string;
  maxPrice?: string;
  tags?: string;
  inStock?: string;
  color?: string;
  material?: string;
  design?: string;
  brand?: string;
  category?: string;
}

export interface CollectionFiltersProps {
  /**
   * Array of products to filter
   */
  products: Product[];
  /**
   * Current filter state (from URL params or state)
   */
  filterState?: FilterState;
  /**
   * Callback when filters are updated
   * Returns an object with filter updates (null values mean remove filter)
   */
  onFilterUpdate: (updates: Record<string, string | null>) => void;
  /**
   * Optional callback when filtered products change
   */
  onFilterChange?: (filtered: Product[]) => void;
  /**
   * Show filters as a button that toggles visibility (default: false)
   */
  showAsButton?: boolean;
  /**
   * Button label when filters are hidden
   */
  buttonLabel?: string;
  /**
   * Button label when filters are visible
   */
  buttonLabelOpen?: string;
  /**
   * Optional className for the container
   */
  className?: string;
  /**
   * Optional className for the button
   */
  buttonClassName?: string;
  /**
   * Currency symbol for price display (default: '₹')
   */
  currencySymbol?: string;

  /**
   * Optional current collection slug (when filters are used on a collection page)
   */
  currentCollectionSlug?: string;

  /**
   * Optional callback when user selects a different category/collection
   */
  onCategoryNavigate?: (categorySlug: string) => void;
}

export function CollectionFilters({ 
  products, 
  filterState,
  onFilterChange, 
  onFilterUpdate,
  showAsButton = false,
  buttonLabel = 'Filters',
  buttonLabelOpen = 'Hide Filters',
  className = '',
  buttonClassName = '',
  currencySymbol = '₹',
}: CollectionFiltersProps) {
  // On small screens with button mode: start closed, on large screens: always open
  const [isOpen, setIsOpen] = useState(!showAsButton);
  
  // Handle window resize - always show on large screens
  useEffect(() => {
    if (!showAsButton) return;
    
    const handleResize = () => {
      if (window.innerWidth >= 1024) { // lg breakpoint
        setIsOpen(true);
      }
    };
    
    // Check on mount
    handleResize();
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [showAsButton]);
  
  // Calculate price range from products
  const maxPrice = Math.max(...products.map(p => p.price), 0);
  const minPrice = Math.min(...products.map(p => p.price), 0);
  
  // Initialize from filterState or defaults
  const [priceRange, setPriceRange] = useState<[number, number]>([
    filterState?.minPrice ? parseFloat(filterState.minPrice) : minPrice,
    filterState?.maxPrice ? parseFloat(filterState.maxPrice) : maxPrice,
  ]);
  const [sortBy, setSortBy] = useState<'name' | 'price-low' | 'price-high'>(
    (filterState?.sort as 'name' | 'price-low' | 'price-high') || 'name'
  );
  const [inStockOnly, setInStockOnly] = useState(filterState?.inStock === 'true');
  
  // Helper function to extract and normalize values from products
  const extractUniqueValues = (
    products: Product[],
    field: 'tags' | 'color' | 'material' | 'design' | 'brand'
  ): string[] => {
    const values = new Set<string>();
    
    products.forEach((p) => {
      if (field === 'brand') {
        // Brand is a single string value
        if (p.brand && typeof p.brand === 'string') {
          const trimmed = p.brand.trim();
          if (trimmed) values.add(trimmed);
        }
      } else {
        // Tags, color, material, design can be arrays or strings
        let fieldValues: string[] = [];
        const fieldValue = p[field];
        
        if (Array.isArray(fieldValue)) {
          fieldValues = fieldValue;
        } else if (typeof fieldValue === 'string') {
          fieldValues = [fieldValue];
        }
        
        // Normalize and add values
        fieldValues.forEach((val) => {
          if (val && typeof val === 'string') {
            const trimmed = val.trim();
            if (trimmed) values.add(trimmed);
          }
        });
      }
    });
    
    return Array.from(values).sort();
  };
  
  // Get unique values from all products in the collection
  const allTags = extractUniqueValues(products, 'tags');
  const allColors = extractUniqueValues(products, 'color');
  const allMaterials = extractUniqueValues(products, 'material');
  const allDesigns = extractUniqueValues(products, 'design');
  const allBrands = extractUniqueValues(products, 'brand');
  
  const [selectedTags, setSelectedTags] = useState<string[]>(
    filterState?.tags ? filterState.tags.split(',') : []
  );
  const [selectedColors, setSelectedColors] = useState<string[]>(
    filterState?.color ? filterState.color.split(',') : []
  );
  const [selectedMaterials, setSelectedMaterials] = useState<string[]>(
    filterState?.material ? filterState.material.split(',') : []
  );
  const [selectedDesigns, setSelectedDesigns] = useState<string[]>(
    filterState?.design ? filterState.design.split(',') : []
  );
  const [selectedBrand, setSelectedBrand] = useState<string>(
    filterState?.brand || ''
  );

  // Update price range when products or filterState change
  useEffect(() => {
    if (maxPrice > 0 && minPrice !== maxPrice && filterState) {
      // Use setTimeout to avoid synchronous setState in effect
      setTimeout(() => {
        setPriceRange([
          filterState.minPrice ? parseFloat(filterState.minPrice) : minPrice,
          filterState.maxPrice ? parseFloat(filterState.maxPrice) : maxPrice,
        ]);
        setSortBy((filterState.sort as 'name' | 'price-low' | 'price-high') || 'name');
        setInStockOnly(filterState.inStock === 'true');
        setSelectedTags(filterState.tags ? filterState.tags.split(',') : []);
        setSelectedColors(filterState.color ? filterState.color.split(',') : []);
        setSelectedMaterials(filterState.material ? filterState.material.split(',') : []);
        setSelectedDesigns(filterState.design ? filterState.design.split(',') : []);
        setSelectedBrand(filterState.brand || '');
      }, 0);
    }
  }, [products, filterState, minPrice, maxPrice]);

  // Notify parent of filtered products if callback provided
  // Use filterProducts utility to avoid code duplication (DRY principle)
  useEffect(() => {
    if (onFilterChange) {
      const filtered = filterProducts(products, {
        minPrice: filterState?.minPrice ? parseFloat(filterState.minPrice) : undefined,
        maxPrice: filterState?.maxPrice ? parseFloat(filterState.maxPrice) : undefined,
        inStock: filterState?.inStock === 'true',
        tags: filterState?.tags ? filterState.tags.split(',') : undefined,
        color: filterState?.color ? filterState.color.split(',') : undefined,
        material: filterState?.material ? filterState.material.split(',') : undefined,
        design: filterState?.design ? filterState.design.split(',') : undefined,
        brand: filterState?.brand || undefined,
      });
      
      onFilterChange(filtered);
    }
  }, [products, filterState, onFilterChange]);

  const updateFilters = (updates: Record<string, string | null>) => {
    onFilterUpdate(updates);
  };

  const handleTagToggle = (tag: string) => {
    const newTags = selectedTags.includes(tag)
      ? selectedTags.filter(t => t !== tag)
      : [...selectedTags, tag];
    setSelectedTags(newTags);
    updateFilters({
      tags: newTags.length > 0 ? newTags.join(',') : null,
    });
  };

  const handleSortChange = (newSort: 'name' | 'price-low' | 'price-high') => {
    setSortBy(newSort);
    updateFilters({
      sort: newSort === 'name' ? null : newSort,
    });
  };

  const handleStockToggle = (checked: boolean) => {
    setInStockOnly(checked);
    updateFilters({
      inStock: checked ? 'true' : null,
    });
  };

  const handlePriceChange = (newRange: [number, number]) => {
    setPriceRange(newRange);
    // Debounce price changes to avoid too many updates
    setTimeout(() => {
      updateFilters({
        minPrice: newRange[0] !== minPrice ? newRange[0].toString() : null,
        maxPrice: newRange[1] !== maxPrice ? newRange[1].toString() : null,
      });
    }, 300);
  };

  const handleColorToggle = (color: string) => {
    const newColors = selectedColors.includes(color)
      ? selectedColors.filter(c => c !== color)
      : [...selectedColors, color];
    setSelectedColors(newColors);
    updateFilters({
      color: newColors.length > 0 ? newColors.join(',') : null,
    });
  };

  const handleMaterialToggle = (material: string) => {
    const newMaterials = selectedMaterials.includes(material)
      ? selectedMaterials.filter(m => m !== material)
      : [...selectedMaterials, material];
    setSelectedMaterials(newMaterials);
    updateFilters({
      material: newMaterials.length > 0 ? newMaterials.join(',') : null,
    });
  };

  const handleDesignToggle = (design: string) => {
    const newDesigns = selectedDesigns.includes(design)
      ? selectedDesigns.filter(d => d !== design)
      : [...selectedDesigns, design];
    setSelectedDesigns(newDesigns);
    updateFilters({
      design: newDesigns.length > 0 ? newDesigns.join(',') : null,
    });
  };

  const handleBrandChange = (brand: string) => {
    setSelectedBrand(brand);
    updateFilters({
      brand: brand || null,
    });
  };

  const resetFilters = () => {
    setPriceRange([minPrice, maxPrice]);
    setSelectedTags([]);
    setSelectedColors([]);
    setSelectedMaterials([]);
    setSelectedDesigns([]);
    setSelectedBrand('');
    setInStockOnly(false);
    setSortBy('name');
    updateFilters({
      sort: null,
      minPrice: null,
      maxPrice: null,
      tags: null,
      color: null,
      material: null,
      design: null,
      brand: null,
      inStock: null,
    });
  };

  return (
    <div className={className}>
      {/* Show button only on small screens (mobile/tablet), hidden on large screens */}
      {showAsButton && (
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={`w-full mb-4 px-4 py-2 text-sm sm:text-base font-semibold bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors flex items-center justify-between lg:hidden ${buttonClassName}`}
          aria-label={isOpen ? 'Hide filters' : 'Show filters'}
        >
          <span>{isOpen ? buttonLabelOpen : buttonLabel}</span>
          <span className="text-lg">{isOpen ? '−' : '+'}</span>
        </button>
      )}

      {/* Always show on large screens (lg and above), toggle on small screens */}
      <div className={`bg-muted/50 rounded-lg p-4 sm:p-6 relative ${showAsButton && !isOpen ? 'hidden lg:block' : ''}`}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg sm:text-xl font-semibold">Filters</h2>
            <button
              onClick={resetFilters}
              className="text-xs sm:text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Reset
            </button>
          </div>

      <div className="space-y-4 sm:space-y-6">
        {/* Brand - Moved to top */}
        {allBrands.length > 0 && (
          <div>
            <label className="block text-sm font-semibold mb-2">Brand</label>
            <CustomSelect
              options={[
                { value: '', label: 'All Brands' },
                ...allBrands.map((brand) => ({ value: brand, label: brand })),
              ]}
              value={selectedBrand}
              onChange={handleBrandChange}
              placeholder="Select brand"
            />
          </div>
        )}

        {/* Sort */}
        <div>
          <label className="block text-sm font-semibold mb-2">Sort By</label>
          <CustomSelect
            options={[
              { value: 'name', label: 'Name (A-Z)' },
              { value: 'price-low', label: 'Price: Low to High' },
              { value: 'price-high', label: 'Price: High to Low' },
            ]}
            value={sortBy}
            onChange={(value) => handleSortChange(value as 'name' | 'price-low' | 'price-high')}
            placeholder="Select sort option"
          />
        </div>

        {/* Price Range */}
        <div>
          <label className="block text-sm font-semibold mb-2">
            Price Range: {currencySymbol}{priceRange[0].toFixed(0)} - {currencySymbol}{priceRange[1].toFixed(0)}
          </label>
          <div className="flex gap-2">
            <input
              type="range"
              min={minPrice}
              max={maxPrice}
              value={priceRange[0]}
              onChange={(e) => {
                handlePriceChange([parseInt(e.target.value), priceRange[1]]);
              }}
              className="flex-1"
            />
            <input
              type="range"
              min={minPrice}
              max={maxPrice}
              value={priceRange[1]}
              onChange={(e) => {
                handlePriceChange([priceRange[0], parseInt(e.target.value)]);
              }}
              className="flex-1"
            />
          </div>
        </div>

        {/* In Stock Only */}
        <div>
          <label 
            htmlFor="in-stock-filter"
            className="flex items-center gap-2 cursor-pointer"
          >
            <input
              id="in-stock-filter"
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => {
                e.stopPropagation();
                handleStockToggle(e.target.checked);
              }}
              className="w-4 h-4 cursor-pointer"
            />
            <span className="text-sm sm:text-base">In Stock Only</span>
          </label>
        </div>

        {/* Tags */}
        {allTags.length > 0 && (
          <div>
            <label className="block text-sm font-semibold mb-2">Tags</label>
            <div className="flex flex-wrap gap-2">
              {allTags.map((tag) => (
                <button
                  key={tag}
                  onClick={() => handleTagToggle(tag)}
                  className={`px-3 py-1 rounded-full text-xs sm:text-sm transition-colors ${
                    selectedTags.includes(tag)
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-background border hover:bg-muted'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Color */}
        {allColors.length > 0 && (
          <div>
            <label className="block text-sm font-semibold mb-2">Color</label>
            <div className="flex flex-wrap gap-2">
              {allColors.map((color) => (
                <button
                  key={color}
                  onClick={() => handleColorToggle(color)}
                  className={`px-3 py-1 rounded-full text-xs sm:text-sm transition-colors ${
                    selectedColors.includes(color)
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-background border hover:bg-muted'
                  }`}
                >
                  {color}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Material */}
        {allMaterials.length > 0 && (
          <div>
            <label className="block text-sm font-semibold mb-2">Material</label>
            <div className="flex flex-wrap gap-2">
              {allMaterials.map((material) => (
                <button
                  key={material}
                  onClick={() => handleMaterialToggle(material)}
                  className={`px-3 py-1 rounded-full text-xs sm:text-sm transition-colors ${
                    selectedMaterials.includes(material)
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-background border hover:bg-muted'
                  }`}
                >
                  {material}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Design */}
        {allDesigns.length > 0 && (
          <div>
            <label className="block text-sm font-semibold mb-2">Design</label>
            <div className="flex flex-wrap gap-2">
              {allDesigns.map((design) => (
                <button
                  key={design}
                  onClick={() => handleDesignToggle(design)}
                  className={`px-3 py-1 rounded-full text-xs sm:text-sm transition-colors ${
                    selectedDesigns.includes(design)
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-background border hover:bg-muted'
                  }`}
                >
                  {design}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      </div>
    </div>
  );
}

