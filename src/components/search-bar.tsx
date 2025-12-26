'use client';

import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { Search, X } from 'lucide-react';
import { storageService } from '@/services/storage-service';
import Image from 'next/image';
import Link from 'next/link';
import { cn } from '@/lib/utils';

interface SearchProduct {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  category?: {
    id: string;
    name: string;
    slug: string;
  };
  brand?: {
    id: string;
    name: string;
    slug: string;
  };
  price?: number;
  image?: string | null;
  rating?: number | null;
}

interface SearchBarProps {
  onFocus?: () => void;
}

export function SearchBar({ onFocus }: SearchBarProps = {}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchProduct[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  const [isMounted, setIsMounted] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [dropdownPosition, setDropdownPosition] = useState({ top: 132, left: 0, width: 0 });
  const [hasSearched, setHasSearched] = useState(false);
  const isInitialLoadRef = useRef(true);
  const isUserInteractionRef = useRef(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Load search history from storage
  useEffect(() => {
    const stored = storageService.get<string[]>('searchHistory', []);
    if (Array.isArray(stored)) {
      setSearchHistory(stored.slice(0, 10));
    }
  }, []);

  // Sync query from URL on mount
  useEffect(() => {
    const urlQuery = searchParams.get('q') || '';
    if (urlQuery && urlQuery !== query) {
      setQuery(urlQuery);
      // Mark that this is initial load, not user interaction
      isInitialLoadRef.current = true;
      isUserInteractionRef.current = false;
    }
  }, []);

  // Save search to history
  const saveToHistory = (searchQuery: string) => {
    if (!searchQuery.trim()) return;
    const updated = [searchQuery, ...searchHistory.filter(h => h !== searchQuery)].slice(0, 10);
    setSearchHistory(updated);
    storageService.set('searchHistory', updated);
  };

  // Search products via API
  useEffect(() => {
    // Clear previous timer
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    if (!query.trim()) {
      setResults([]);
      setIsOpen(false);
      setHasSearched(false);
      return;
    }

    setHasSearched(true);

    // Debounce search
    debounceTimerRef.current = setTimeout(async () => {
      setIsLoading(true);
      try {
        const response = await fetch(`/api/products/search?q=${encodeURIComponent(query.trim())}&limit=8`);
        if (response.ok) {
          const result = await response.json();
          const products = result.data?.products || [];
          
          // Transform products to match our interface
          const transformedProducts = products.map((product: any) => ({
            id: product.id,
            name: product.name,
            slug: product.slug,
            description: product.description,
            category: product.category,
            brand: product.brand,
            price: product.price,
            compareAtPrice: product.compareAtPrice,
            image: product.image,
            rating: product.rating ? Number(product.rating) : null,
          }));
          
          setResults(transformedProducts);
          // Only open dropdown if user has interacted (not on initial load from URL)
          if (isUserInteractionRef.current) {
            setIsOpen(true);
          }
        } else {
          setResults([]);
          // Only open dropdown if user has interacted (not on initial load from URL)
          if (isUserInteractionRef.current) {
            setIsOpen(true);
          }
        }
      } catch (error) {
        console.error('Search error:', error);
        setResults([]);
        // Only open dropdown if user has interacted (not on initial load from URL)
        if (isUserInteractionRef.current) {
          setIsOpen(true);
        }
      } finally {
        setIsLoading(false);
        // Reset initial load flag after first search completes
        if (isInitialLoadRef.current) {
          isInitialLoadRef.current = false;
        }
      }
    }, 300);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [query]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      // Check if click is inside search input container
      const isInsideSearch = searchRef.current && searchRef.current.contains(target);
      // Check if click is inside dropdown (which is portaled to body)
      const dropdown = document.querySelector('[data-search-dropdown]');
      const isInsideDropdown = dropdown && dropdown.contains(target);
      
      if (!isInsideSearch && !isInsideDropdown) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen && e.key === 'Escape') {
          setIsOpen(false);
          searchInputRef.current?.blur();
        return;
      }

      if (!isOpen || results.length === 0) return;

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex(prev => (prev < results.length - 1 ? prev + 1 : prev));
          break;
        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex(prev => (prev > 0 ? prev - 1 : -1));
          break;
        case 'Enter':
          e.preventDefault();
          if (selectedIndex >= 0 && results[selectedIndex]) {
            const product = results[selectedIndex];
            saveToHistory(query);
            router.push(`/products/${product.id}`);
            setIsOpen(false);
          } else if (results.length > 0) {
            saveToHistory(query);
            router.push(`/products/${results[0].id}`);
            setIsOpen(false);
          } else if (query.trim()) {
            // Navigate to products page with search query
            saveToHistory(query);
            router.push(`/products?q=${encodeURIComponent(query.trim())}`);
            setIsOpen(false);
          }
          break;
        case 'Escape':
          e.preventDefault();
          setIsOpen(false);
          searchInputRef.current?.blur();
          break;
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      return () => {
        document.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [isOpen, results, selectedIndex, query, router]);

  // Scroll selected item into view
  useEffect(() => {
    if (selectedIndex >= 0 && resultsRef.current) {
      const selectedElement = resultsRef.current.children[selectedIndex] as HTMLElement;
      if (selectedElement) {
        selectedElement.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
  }, [selectedIndex]);

  // Highlight search terms in text
  const highlightText = (text: string, query: string) => {
    if (!query.trim() || !text) return text;
    const parts = text.split(new RegExp(`(${query})`, 'gi'));
    return parts.map((part, i) => 
      part.toLowerCase() === query.toLowerCase() ? (
        <mark key={i} className="bg-yellow-200 font-semibold">{part}</mark>
      ) : part
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!query.trim()) return;
    
    saveToHistory(query);
    
    // Navigate to products page with search query
    router.push(`/products?q=${encodeURIComponent(query.trim())}`);
    setIsOpen(false);
  };

  const handleProductClick = (product: SearchProduct, e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    saveToHistory(query);
    setIsOpen(false);
    router.push(`/products/${product.id}`);
  };

  // Blur search input when cart is open (listens to cart visibility events)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const syncCartState = (open: boolean) => {
      setIsCartOpen(open);
      if (open) {
        searchInputRef.current?.blur();
        setIsOpen(false);
      }
    };

    // Align with current cart state on mount
    if (document.body?.dataset?.cartOpen === 'true') {
      syncCartState(true);
    }

    const handleCartVisibility = (event: Event) => {
      const open = Boolean((event as CustomEvent<boolean>).detail);
      syncCartState(open);
    };

    window.addEventListener('cart:visibility-changed', handleCartVisibility);
    return () => {
      window.removeEventListener('cart:visibility-changed', handleCartVisibility);
    };
  }, []);

  const updateDropdownPosition = () => {
    if (!searchRef.current) return;
    const rect = searchRef.current.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const containerMaxWidth = Math.min(1024, viewportWidth - 24); // align with header max width (approx 4xl + padding)
    const clampedWidth = Math.min(rect.width, viewportWidth);
    const alignedWidth = Math.min(clampedWidth, containerMaxWidth);
    const left = Math.max(0, Math.min(rect.left, viewportWidth - alignedWidth));

    setDropdownPosition({
      top: rect.bottom + 8,
      left,
      width: alignedWidth,
    });
  };

  useEffect(() => {
    if (!isOpen) return;
    const handlePosition = () => updateDropdownPosition();
    updateDropdownPosition();
    window.addEventListener('resize', handlePosition);
    window.addEventListener('scroll', handlePosition, true);
    return () => {
      window.removeEventListener('resize', handlePosition);
      window.removeEventListener('scroll', handlePosition, true);
    };
  }, [isOpen]);

  const shouldShowDropdown =
    isMounted &&
    isOpen &&
    (results.length > 0 || searchHistory.length > 0 || (hasSearched && Boolean(query.trim())));

  return (
    <div 
      ref={searchRef} 
      className={cn(
        "relative w-full transition-opacity duration-200",
        isCartOpen && "opacity-50 pointer-events-none"
      )}
      style={{ zIndex: 100 }}
    >
      <form onSubmit={handleSubmit} className="relative">
        <div className={cn(
          "relative flex items-center h-11 bg-white rounded-md border border-gray-300 transition-all duration-200 shadow-sm focus-within:bg-white",
          isCartOpen && "pointer-events-none"
        )}>
          <Search className="h-4 w-4 text-gray-500 ml-4 flex-shrink-0" />
          <input
            ref={searchInputRef}
            type="text"
            placeholder="Search for products, brands and more"
            value={query}
            disabled={isCartOpen}
            onChange={(e) => {
              if (!isCartOpen) {
                const nextValue = e.target.value;
                setQuery(nextValue);
                setSelectedIndex(-1);
                // Mark as user interaction when typing
                isUserInteractionRef.current = true;
                isInitialLoadRef.current = false;
                if (!nextValue.trim()) {
                  setResults([]);
                  setIsOpen(false);
                  setHasSearched(false);
                }
              }
            }}
            onFocus={() => {
              if (!isCartOpen) {
                if (onFocus) onFocus();
                // Mark as user interaction when focusing
                isUserInteractionRef.current = true;
                isInitialLoadRef.current = false;
                if (results.length > 0 || query.trim()) {
                  setIsOpen(true);
                }
              }
            }}
            onKeyDown={(e) => {
              // Handle Enter key in input
              if (e.key === 'Enter') {
                e.preventDefault();
                if (selectedIndex >= 0 && results[selectedIndex]) {
                  const product = results[selectedIndex];
                  saveToHistory(query);
                  router.push(`/products/${product.id}`);
                  setIsOpen(false);
                } else if (results.length > 0) {
                  saveToHistory(query);
                  router.push(`/products/${results[0].id}`);
                  setIsOpen(false);
                } else if (query.trim()) {
                  saveToHistory(query);
                  router.push(`/products?q=${encodeURIComponent(query.trim())}`);
                  setIsOpen(false);
                }
              }
            }}
            className="flex-1 w-full px-3 py-2.5 text-sm bg-white border-0 focus:outline-none focus:ring-0 focus:bg-white disabled:opacity-50 placeholder-gray-500 text-gray-900"
            />
            {query && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setQuery('');
                  setResults([]);
                  setIsOpen(false);
                  setHasSearched(false);
                if (pathname?.startsWith('/products')) {
                    const params = new URLSearchParams(searchParams.toString());
                    params.delete('q');
                    const newQueryString = params.toString();
                  router.replace(newQueryString ? `${pathname}?${newQueryString}` : pathname);
                  }
                  setTimeout(() => {
                    searchInputRef.current?.focus();
                  }, 50);
                }}
              className="flex-shrink-0 p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors mr-1"
                aria-label="Clear search"
                title="Clear search"
              >
              <X className="w-4 h-4" />
              </button>
            )}
          {/* Search Button - Light Blue */}
          {/* Disable search button when cart is open */}
          <button
            type="submit"
            disabled={isLoading || !query.trim() || isCartOpen}
            className={cn(
              "flex-shrink-0 h-full px-4 bg-blue-100 text-blue-700 rounded-r-md transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed font-medium text-sm flex items-center justify-center",
              !isCartOpen && "hover:bg-blue-200"
            )}
            aria-label="Search"
            title="Search"
          >
            <Search className="h-4 w-4" />
          </button>
        </div>

        {/* Search Results Dropdown */}
        {shouldShowDropdown &&
          createPortal(
            <>
              <div
                className="fixed inset-0 z-[75] bg-slate-900/25 backdrop-blur-sm transition-opacity pointer-events-auto"
                onClick={(e) => {
                  e.preventDefault();
                  setIsOpen(false);
                }}
              />
              <div
                data-search-dropdown
                className="fixed z-[90] pointer-events-auto"
                style={{
                  top: dropdownPosition.top,
                  left: dropdownPosition.left,
                  width: dropdownPosition.width || '100%',
                }}
                onClick={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
              >
                <div className="border-2 border-gray-200 dark:border-white/20 bg-white dark:bg-[#060319] shadow-[0_24px_70px_rgba(15,23,42,0.25)] dark:shadow-[0_24px_70px_rgba(0,0,0,0.8)] overflow-hidden">
                  {isLoading ? (
                    <div className="p-6 text-center text-gray-600 dark:text-gray-400 text-sm font-semibold">Searching...</div>
                  ) : results.length > 0 ? (
                    <div ref={resultsRef} className="max-h-[60vh] overflow-y-auto py-3">
                      {results.map((product, index) => {
                        const imageUrl = product.image
                          ? product.image.startsWith('http') || product.image.startsWith('/')
                            ? product.image
                            : `/api/images/${product.image}`
                          : null;

                        return (
                          <Link
                            key={product.id}
                            href={`/products/${product.id}`}
                            onClick={(e) => handleProductClick(product, e)}
                            onMouseEnter={() => setSelectedIndex(index)}
                            className={cn(
                              "flex items-center gap-3 px-6 py-4 transition-all duration-200 border-b border-gray-100 dark:border-white/10 last:border-b-0 cursor-pointer relative group",
                              index === selectedIndex 
                                ? "bg-gray-50/80 dark:bg-white/15" 
                                : "bg-white dark:bg-[#060319] hover:bg-gray-50/80 dark:hover:bg-white/15"
                            )}
                          >
                            {imageUrl ? (
                              <div className="relative h-14 w-14 flex-shrink-0 overflow-hidden rounded-xl border border-gray-200 dark:border-white/20 bg-gray-100 dark:bg-white/5">
                                <Image
                                  src={imageUrl}
                                  alt={product.name}
                                  fill
                                  className="object-cover"
                                  sizes="56px"
                                />
                              </div>
                            ) : (
                              <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-xl border border-dashed border-gray-300 dark:border-white/20 bg-gray-50 dark:bg-white/5">
                                <Search className="h-5 w-5 text-gray-400 dark:text-gray-500" />
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-semibold text-gray-900 dark:text-white group-hover:text-gray-900 dark:group-hover:text-white line-clamp-1">
                                {highlightText(product.name, query)}
                              </div>
                              {product.category && (
                                <div className="mt-0.5 text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                                  {product.category.name}
                                </div>
                              )}
                              {product.price && (
                                <div className="mt-1 text-sm font-bold text-blue-700 dark:text-blue-400">
                                  ₹{Number(product.price).toLocaleString()}
                                </div>
                              )}
                            </div>
                          </Link>
                        );
                      })}
                      {query.trim() && (
                        <Link
                          href={`/products?q=${encodeURIComponent(query.trim())}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            saveToHistory(query);
                            setIsOpen(false);
                          }}
                          className="block px-6 py-4 text-center text-sm font-semibold text-blue-700 dark:text-blue-400 bg-gray-50 dark:bg-white/5 hover:bg-gray-50/80 dark:hover:bg-white/15 border-t-2 border-gray-200 dark:border-white/10 cursor-pointer transition-all duration-200"
                        >
                          View all results for "{query}"
                        </Link>
                      )}
                    </div>
                  ) : hasSearched && query.trim() ? (
                    <div className="max-h-[60vh] overflow-y-auto py-10 px-8 text-center space-y-6">
                      <div className="text-xl font-semibold text-gray-900 dark:text-white">
                        No results for "{query.trim()}"
                      </div>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        Try different keywords or check your spelling.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          // Clear search UI state and go to full products listing
                          setIsOpen(false);
                          setHasSearched(false);
                          setResults([]);
                          setQuery('');
                          router.push('/products');
                        }}
                        className="inline-flex items-center justify-center rounded-full border border-gray-200 dark:border-white/20 px-5 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50/80 dark:hover:bg-white/10 transition-all duration-200"
                      >
                        Browse all products
                      </button>
                    </div>
                  ) : searchHistory.length > 0 && !query.trim() ? (
                    <div className="max-h-[60vh] overflow-y-auto py-2">
                      <div className="px-6 py-3 text-xs font-bold uppercase tracking-[0.2em] text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-white/5">
                        Recent Searches
                      </div>
                      {searchHistory.map((term) => (
                        <button
                          key={term}
                          onClick={() => {
                            setQuery(term);
                            searchInputRef.current?.focus();
                          }}
                          className="w-full text-left px-6 py-3 text-sm font-medium text-gray-800 dark:text-gray-200 hover:bg-gray-50/80 dark:hover:bg-white/15 hover:text-gray-900 dark:hover:text-white transition-all duration-200"
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            </>,
            document.body
          )}
      </form>
    </div>
  );
}
