'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';

interface Suggestion {
  type: 'product' | 'category' | 'brand';
  id: string;
  name: string;
  slug: string;
  category?: string;
  url: string;
}

interface SearchAutocompleteProps {
  onSelect?: (suggestion: Suggestion) => void;
  placeholder?: string;
}

export function SearchAutocomplete({ 
  onSelect, 
  placeholder = 'Search products...' 
}: SearchAutocompleteProps) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<{
    suggestions: Suggestion[];
    categories: Suggestion[];
    brands: Suggestion[];
  }>({ suggestions: [], categories: [], brands: [] });
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (query.length < 2) {
      setSuggestions({ suggestions: [], categories: [], brands: [] });
      setIsOpen(false);
      return;
    }

    const fetchSuggestions = async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/products/search/suggestions?q=${encodeURIComponent(query)}&limit=10`);
        if (response.ok) {
          const data = await response.json();
          setSuggestions(data);
          setIsOpen(true);
        }
      } catch (error) {
        console.error('Error fetching suggestions:', error);
      } finally {
        setLoading(false);
      }
    };

    const debounceTimer = setTimeout(fetchSuggestions, 300);
    return () => clearTimeout(debounceTimer);
  }, [query]);

  const handleSelect = (suggestion: Suggestion) => {
    setQuery('');
    setIsOpen(false);
    if (onSelect) {
      onSelect(suggestion);
    }
  };

  const hasResults = suggestions.suggestions.length > 0 || 
                     suggestions.categories.length > 0 || 
                     suggestions.brands.length > 0;

  return (
    <div ref={containerRef} className="relative w-full">
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => {
          if (hasResults) setIsOpen(true);
        }}
        placeholder={placeholder}
        className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
      />

      {isOpen && (hasResults || loading) && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-96 overflow-y-auto">
          {loading ? (
            <div className="p-4 text-center text-gray-500">Loading...</div>
          ) : (
            <>
              {/* Products */}
              {suggestions.suggestions.length > 0 && (
                <div className="p-2">
                  <div className="px-2 py-1 text-xs font-semibold text-gray-500 uppercase">
                    Products
                  </div>
                  {suggestions.suggestions.map((suggestion) => (
                    <Link
                      key={suggestion.id}
                      href={suggestion.url}
                      onClick={() => handleSelect(suggestion)}
                      className="block px-2 py-2 hover:bg-gray-100 rounded cursor-pointer"
                    >
                      <div className="font-medium text-gray-900">{suggestion.name}</div>
                      {suggestion.category && (
                        <div className="text-xs text-gray-500">{suggestion.category}</div>
                      )}
                    </Link>
                  ))}
                </div>
              )}

              {/* Categories */}
              {suggestions.categories.length > 0 && (
                <div className="p-2 border-t">
                  <div className="px-2 py-1 text-xs font-semibold text-gray-500 uppercase">
                    Categories
                  </div>
                  {suggestions.categories.map((suggestion) => (
                    <Link
                      key={suggestion.id}
                      href={suggestion.url}
                      onClick={() => handleSelect(suggestion)}
                      className="block px-2 py-2 hover:bg-gray-100 rounded cursor-pointer"
                    >
                      <div className="font-medium text-gray-900">{suggestion.name}</div>
                    </Link>
                  ))}
                </div>
              )}

              {/* Brands */}
              {suggestions.brands.length > 0 && (
                <div className="p-2 border-t">
                  <div className="px-2 py-1 text-xs font-semibold text-gray-500 uppercase">
                    Brands
                  </div>
                  {suggestions.brands.map((suggestion) => (
                    <Link
                      key={suggestion.id}
                      href={suggestion.url}
                      onClick={() => handleSelect(suggestion)}
                      className="block px-2 py-2 hover:bg-gray-100 rounded cursor-pointer"
                    >
                      <div className="font-medium text-gray-900">{suggestion.name}</div>
                    </Link>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

