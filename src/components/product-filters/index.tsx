'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { CustomSelect } from '@/components/custom-select';
import { MultiSelect } from '@/components/ui/multi-select';
import { Input } from '@/components/ui/input';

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

interface ProductFiltersProps {
  filters: FilterOption[];
  selectedFilters: Record<string, string[]>;
  onFilterChange: (key: string, values: string[]) => void;
  onClearAllFilters?: () => void;
  priceRange?: {
    min: number;
    max: number;
  };
  onPriceRangeChange?: (min: number, max: number) => void;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  inStock?: boolean;
  onInStockChange?: (inStock: boolean) => void;
  ratingMin?: number;
  onRatingMinChange?: (rating: number) => void;
  suppliers?: Array<{ id: string; name: string; count: number }>;
  selectedSupplierIds?: string[];
  onSupplierChange?: (supplierIds: string[]) => void;
}

export function ProductFilters({
  filters,
  selectedFilters,
  onFilterChange,
  onClearAllFilters,
  priceRange,
  onPriceRangeChange,
  searchQuery = '',
  onSearchChange,
  inStock = false,
  onInStockChange,
  ratingMin,
  onRatingMinChange,
  suppliers = [],
  selectedSupplierIds = [],
  onSupplierChange
}: ProductFiltersProps) {
  const [localPriceRange, setLocalPriceRange] = useState({
    min: priceRange?.min || 0,
    max: priceRange?.max || 10000
  });
  const [localPriceInputs, setLocalPriceInputs] = useState({
    min: priceRange?.min?.toString() || '',
    max: priceRange?.max?.toString() || ''
  });
  const [appliedPriceRange, setAppliedPriceRange] = useState<{ min: number; max: number } | null>(null);
  const [localSearchQuery, setLocalSearchQuery] = useState(searchQuery || '');
  const [localRatingMin, setLocalRatingMin] = useState(ratingMin?.toString() || '');
  const searchDebounceRef = useRef<NodeJS.Timeout | null>(null);
  const priceDebounceRef = useRef<NodeJS.Timeout | null>(null);
  const isInitialMount = useRef(true);

  useEffect(() => {
    if (priceRange) {
      setLocalPriceRange(priceRange);
      // Only update inputs if we haven't applied a custom price range
      // or if the priceRange matches what we applied (meaning it's from URL params)
      if (!appliedPriceRange || 
          (priceRange.min === appliedPriceRange.min && priceRange.max === appliedPriceRange.max)) {
        setLocalPriceInputs({
          min: priceRange.min?.toString() || '',
          max: priceRange.max?.toString() || ''
        });
      }
    }
  }, [priceRange, appliedPriceRange]);

  // Sync searchQuery from URL/props to local state
  useEffect(() => {
    // Always sync when searchQuery prop changes (from URL navigation)
    setLocalSearchQuery(searchQuery || '');
    // Reset initial mount flag when searchQuery prop changes (from URL)
    if (isInitialMount.current) {
      isInitialMount.current = false;
    }
  }, [searchQuery]);

  useEffect(() => {
    setLocalRatingMin(ratingMin?.toString() || '');
  }, [ratingMin]);

  // Debounce search input (only when user types, not on initial mount or prop changes)
  useEffect(() => {
    // Skip debounce on initial mount
    if (isInitialMount.current) {
      return;
    }

    // Only trigger if the local value is different from the prop value
    if (localSearchQuery === searchQuery) {
      return;
    }

    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current);
    }

    if (onSearchChange) {
      searchDebounceRef.current = setTimeout(() => {
        // Only call if value is still different (user might have changed it)
        if (localSearchQuery !== searchQuery) {
          onSearchChange(localSearchQuery);
        }
      }, 500); // 500ms debounce
    }

    return () => {
      if (searchDebounceRef.current) {
        clearTimeout(searchDebounceRef.current);
      }
    };
  }, [localSearchQuery, searchQuery]); // Removed onSearchChange from deps to prevent infinite loops

  // Debounce price range changes
  useEffect(() => {
    // Skip debounce on initial mount or when syncing from props
    if (isInitialMount.current) {
      return;
    }

    // Skip if values match the current price range (from URL)
    const currentMin = localPriceInputs.min === '' ? 0 : parseInt(localPriceInputs.min) || 0;
    const currentMax = localPriceInputs.max === '' ? 10000 : parseInt(localPriceInputs.max) || 10000;
    if (currentMin === priceRange?.min && currentMax === priceRange?.max) {
      return;
    }

    if (priceDebounceRef.current) {
      clearTimeout(priceDebounceRef.current);
    }

    if (onPriceRangeChange) {
      priceDebounceRef.current = setTimeout(() => {
        const min = localPriceInputs.min === '' ? 0 : parseInt(localPriceInputs.min) || 0;
        const max = localPriceInputs.max === '' ? 10000 : parseInt(localPriceInputs.max) || 10000;
        
        // Only apply if values have changed
        if ((min !== priceRange?.min || max !== priceRange?.max) && onPriceRangeChange) {
          const appliedRange = { min, max };
          setLocalPriceRange(appliedRange);
          setAppliedPriceRange(appliedRange);
          onPriceRangeChange(min, max);
        }
      }, 500); // 500ms debounce
    }

    return () => {
      if (priceDebounceRef.current) {
        clearTimeout(priceDebounceRef.current);
      }
    };
  }, [localPriceInputs.min, localPriceInputs.max, onPriceRangeChange, priceRange]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Mark that user is typing (not a prop change)
    if (isInitialMount.current) {
      isInitialMount.current = false;
    }
    setLocalSearchQuery(value);
  };

  const handleRatingMinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setLocalRatingMin(value);
    if (onRatingMinChange) {
      const rating = parseFloat(value);
      onRatingMinChange(isNaN(rating) ? 0 : rating);
    }
  };

  return (
    <form
      className="space-y-4 p-4 rounded-lg border shadow-sm bg-card border-border"
      onSubmit={(e) => e.preventDefault()}
    >
      {/* Search Query */}
      {onSearchChange && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="filter-search" className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500 dark:text-slate-400">
            Search
          </label>
          <Input
            id="filter-search"
            type="search"
            value={localSearchQuery}
            onChange={handleSearchChange}
            placeholder="Search products..."
            showClearButton={true}
            containerClassName="w-full"
          />
        </div>
      )}

      {/* Product Type Filter */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="filter-product-type" className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500 dark:text-slate-400">
          Product Type
        </label>
        <CustomSelect
          options={[
            { value: '', label: 'All Types' },
            { value: 'featured', label: 'Featured' },
            { value: 'trending', label: 'Trending' },
            { value: 'new', label: 'New Arrivals' },
            { value: 'offers', label: 'Special Offers' }
          ]}
          value={selectedFilters.type?.[0] || ''}
          onChange={(value) => {
            onFilterChange('type', value ? [value] : []);
          }}
          placeholder="Select product type"
          className="w-full"
        />
      </div>

      {/* Price Range */}
      {priceRange && onPriceRangeChange && (
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500 dark:text-slate-400">
            Price Range
          </label>
          <div className="flex gap-2">
            <Input
              type="number"
              placeholder="Min"
              min="0"
              step="1"
              value={localPriceInputs.min}
              onChange={(e) => {
                const value = e.target.value;
                // Allow empty string or non-negative numbers
                if (value === '' || (!isNaN(Number(value)) && Number(value) >= 0)) {
                  setLocalPriceInputs(prev => ({
                    ...prev,
                    min: value
                  }));
                }
              }}
              containerClassName="w-full"
              showClearButton={false}
            />
            <Input
              type="number"
              placeholder="Max"
              min="0"
              step="1"
              value={localPriceInputs.max}
              onChange={(e) => {
                const value = e.target.value;
                // Allow empty string or non-negative numbers
                if (value === '' || (!isNaN(Number(value)) && Number(value) >= 0)) {
                  setLocalPriceInputs(prev => ({
                    ...prev,
                    max: value
                  }));
                }
              }}
              containerClassName="w-full"
              showClearButton={false}
            />
          </div>
        </div>
      )}

      {/* In Stock Filter */}
      {onInStockChange && (
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500 dark:text-slate-400">
            Availability
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={inStock}
              onChange={(e) => onInStockChange(e.target.checked)}
              className="w-4 h-4 text-primary rounded focus:ring-primary"
            />
            <span className="text-sm text-foreground">In Stock Only</span>
          </label>
        </div>
      )}

      {/* Rating Filter */}
      {onRatingMinChange && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="filter-rating" className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500 dark:text-slate-400">
            Minimum Rating
          </label>
          <Input
            id="filter-rating"
            type="number"
            min="0"
            max="5"
            step="0.1"
            value={localRatingMin}
            onChange={handleRatingMinChange}
            placeholder="0.0"
            containerClassName="w-full"
            showClearButton={true}
            onClear={() => {
              setLocalRatingMin('');
              onRatingMinChange(0);
            }}
          />
        </div>
      )}

      {/* Supplier Filter */}
      {suppliers.length > 0 && onSupplierChange && (
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500 dark:text-slate-400">
            Supplier
          </label>
          <div className="w-full [&>button]:h-9 [&>button]:min-h-9">
            <MultiSelect
              options={suppliers.map(supplier => ({
                value: supplier.id,
                label: `${supplier.name} (${supplier.count})`
              }))}
              value={selectedSupplierIds}
              onChange={(values) => {
                onSupplierChange(values);
              }}
              placeholder="Select suppliers..."
              searchable={suppliers.length > 5}
              searchPlaceholder="Search suppliers..."
              showClearButton={true}
              containerClassName="w-full"
            />
          </div>
        </div>
      )}

      {/* Attribute Filters */}
      {filters.length === 0 ? (
        <div className="flex flex-col gap-1.5">
          <p className="text-xs text-gray-500">No filters available</p>
        </div>
      ) : (
        filters.map((filter) => {
          // Only render filters that have values
          if (!filter.values || filter.values.length === 0) {
            return null;
          }

          // Use stable array reference to prevent unnecessary re-renders
          const selectedValues = selectedFilters[filter.key] || [];
          const isColorFilter = filter.key.toLowerCase() === 'color';
          const isMultiSelect = filter.is_multi_valued !== false;
          const hasManyOptions = filter.values.length > 10;
          const useSelect = hasManyOptions || filter.widget_type === 'select';

          // Convert filter values to select options
          const selectOptions = filter.values.map(option => {
            let label = option.display_name || option.value;
            let colorHex: string | undefined = undefined;
            
            // For color filters, parse display_name to extract color name and hex code
            if (isColorFilter && option.display_name) {
              const parts = option.display_name.split('|');
              // Use the part before | as the label (color name)
              label = parts[0]?.trim() || option.value;
              // Use the part after | as the hex code if it exists
              const hexPart = parts[1]?.trim();
              if (hexPart && hexPart.startsWith('#')) {
                colorHex = hexPart.toLowerCase();
              } else if (!hexPart) {
                // If no hex code in display_name, try using the value as hex if it looks like a hex code
                const valueAsHex = option.value.trim();
                if (valueAsHex.startsWith('#') && /^#[0-9A-Fa-f]{6}$/.test(valueAsHex)) {
                  colorHex = valueAsHex.toLowerCase();
                }
              }
            } else if (isColorFilter) {
              // If no display_name, try using the value as hex if it looks like a hex code
              const valueAsHex = option.value.trim();
              if (valueAsHex.startsWith('#') && /^#[0-9A-Fa-f]{6}$/.test(valueAsHex)) {
                colorHex = valueAsHex.toLowerCase();
              }
            }
            
            return {
            value: option.value,
              label: label,
              colorHex: colorHex,
            };
          });

          // Normalize selected values for comparison (handle case sensitivity)
          const normalizedSelectedValues = selectedValues.map(v => v.toLowerCase());
          const isValueSelected = (value: string) => {
            return normalizedSelectedValues.includes(value.toLowerCase());
          };

          return (
            <div key={filter.key} className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500 dark:text-slate-400 capitalize">
                {filter.name || filter.key}
              </label>
              
              {useSelect ? (
                // Use select/multi-select dropdown for filters with many options or when widget_type is 'select'
                isMultiSelect ? (
                  <div className="w-full [&>button]:h-9 [&>button]:min-h-9">
                    <MultiSelect
                      options={selectOptions}
                      value={selectedValues}
                      onChange={(values) => {
                        console.log('MultiSelect onChange:', filter.key, values);
                        onFilterChange(filter.key, values);
                      }}
                      placeholder={`Select ${filter.name || filter.key}...`}
                      searchable={hasManyOptions}
                      searchPlaceholder={`Search ${filter.name || filter.key}...`}
                      showClearButton={true}
                      containerClassName="w-full"
                    />
                  </div>
                ) : (
                  <CustomSelect
                    options={[
                      { value: '', label: `All ${filter.name || filter.key}` },
                      ...selectOptions
                    ]}
                    value={selectedValues[0] || ''}
                    onChange={(value) => {
                      console.log('CustomSelect onChange:', filter.key, value);
                      onFilterChange(filter.key, value ? [value] : []);
                    }}
                    placeholder={`Select ${filter.name || filter.key}...`}
                    searchable={hasManyOptions}
                    className="w-full"
                  />
                )
              ) : isColorFilter && filter.values.length <= 12 ? (
                // Color swatches for small color lists
                <div className="flex flex-wrap gap-2">
                  {filter.values.map((option) => {
                    const isSelected = isValueSelected(option.value);
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          if (isMultiSelect) {
                            const currentSelected = selectedValues.filter(v => 
                              v.toLowerCase() !== option.value.toLowerCase()
                            );
                            const newValues = isSelected
                              ? currentSelected
                              : [...currentSelected, option.value];
                            onFilterChange(filter.key, newValues);
                          } else {
                            onFilterChange(filter.key, isSelected ? [] : [option.value]);
                          }
                        }}
                        className={`w-8 h-8 rounded-full border-2 transition-all ${
                          isSelected
                            ? 'border-primary ring-2 ring-primary/20'
                            : 'border-border hover:border-primary/50'
                        }`}
                        style={{
                          backgroundColor: option.value.toLowerCase()
                        }}
                        title={option.display_name || option.value}
                        aria-label={option.display_name || option.value}
                      />
                    );
                  })}
                </div>
              ) : (
                // Checkbox/radio buttons for small lists
                <div className="space-y-1.5">
                  {filter.values.map((option) => {
                    const isSelected = isValueSelected(option.value);
                    return (
                      <label
                        key={option.value}
                        className="flex items-center gap-2 cursor-pointer hover:bg-muted/50 p-1.5 rounded text-sm"
                      >
                        <input
                          type={isMultiSelect ? 'checkbox' : 'radio'}
                          checked={isSelected}
                          onChange={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            if (isMultiSelect) {
                              const currentSelected = selectedValues.filter(v => 
                                v.toLowerCase() !== option.value.toLowerCase()
                              );
                              const newValues = isSelected
                                ? currentSelected
                                : [...currentSelected, option.value];
                              onFilterChange(filter.key, newValues);
                            } else {
                              onFilterChange(filter.key, isSelected ? [] : [option.value]);
                            }
                          }}
                          className="w-4 h-4 text-primary"
                        />
                        <span className="flex-1 text-sm text-foreground">{option.display_name || option.value}</span>
                        {option.count !== undefined && (
                          <span className="text-xs text-muted-foreground">({option.count})</span>
                        )}
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })
      )}

      {/* Clear Filters */}
      {Object.keys(selectedFilters).length > 0 && (
        <div className="pt-2 border-t">
          <button
            type="button"
            onClick={() => {
              // Use the provided onClearAllFilters if available, otherwise fall back to individual clears
              if (onClearAllFilters) {
                onClearAllFilters();
              } else {
                // Fallback: clear each filter individually (may cause multiple navigations)
              Object.keys(selectedFilters).forEach(key => {
                onFilterChange(key, []);
              });
              }
            }}
            className="w-full text-sm text-muted-foreground hover:text-foreground font-medium py-1.5 transition-colors"
          >
            Clear All Filters
          </button>
        </div>
      )}
    </form>
  );
}

