'use client';

import { useState, useEffect, useRef } from 'react';
import { X, ChevronDown, Search } from 'lucide-react';

interface SearchableSelectProps {
  label: string;
  id: string;
  value: string;
  onChange: (value: string) => void;
  onClear?: () => void;
  placeholder?: string;
  searchPlaceholder?: string;
  fetchOptions: (search: string) => Promise<Array<{ value: string; label: string }>>;
  initialOptions?: Array<{ value: string; label: string }>;
  minOptionsForSearch?: number;
}

export function SearchableSelect({
  label,
  id,
  value,
  onChange,
  onClear,
  placeholder = 'Select...',
  searchPlaceholder = 'Search...',
  fetchOptions,
  initialOptions = [],
  minOptionsForSearch = 15,
}: SearchableSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [options, setOptions] = useState<Array<{ value: string; label: string }>>(initialOptions);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedLabel, setSelectedLabel] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Determine if we should use search functionality
  const useSearch = initialOptions.length >= minOptionsForSearch;

  // Set selected label on mount and when value changes
  useEffect(() => {
    if (value) {
      const selected = [...initialOptions, ...options].find(opt => opt.value === value);
      setSelectedLabel(selected?.label || '');
    } else {
      setSelectedLabel('');
    }
  }, [value, initialOptions, options]);

  // Fetch options when search term changes (only if using search)
  useEffect(() => {
    if (!useSearch || !isOpen) return;

    const timeoutId = setTimeout(async () => {
      setIsLoading(true);
      try {
        const fetchedOptions = await fetchOptions(searchTerm);
        setOptions(fetchedOptions);
      } catch (error) {
        console.error('Error fetching options:', error);
        setOptions([]);
      } finally {
        setIsLoading(false);
      }
    }, 300); // Debounce for 300ms

    return () => clearTimeout(timeoutId);
  }, [searchTerm, isOpen, useSearch, fetchOptions]);

  // Load initial options when dropdown opens (if using search)
  useEffect(() => {
    if (isOpen && useSearch && options.length === 0 && !isLoading) {
      setIsLoading(true);
      fetchOptions('')
        .then(setOptions)
        .catch(console.error)
        .finally(() => setIsLoading(false));
    }
  }, [isOpen, useSearch, fetchOptions]);

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOpen && useSearch && searchInputRef.current) {
      setTimeout(() => searchInputRef.current?.focus(), 100);
    }
  }, [isOpen, useSearch]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (optionValue: string) => {
    onChange(optionValue);
    setIsOpen(false);
    setSearchTerm('');
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange('');
    if (onClear) onClear();
  };

  const displayOptions = useSearch ? options : initialOptions;
  const filteredOptions = useSearch
    ? displayOptions
    : displayOptions.filter(opt =>
        opt.label.toLowerCase().includes(searchTerm.toLowerCase())
      );

  return (
    <div className="relative" ref={dropdownRef}>
      <label htmlFor={id} className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
        {label}
      </label>
      <div className="relative">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="w-full rounded-lg border border-gray-200 px-3 py-2 pr-3 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-left flex items-center justify-between bg-white dark:border-slate-700 dark:bg-slate-900"
        >
          <span className={value ? 'text-gray-900 dark:text-white' : 'text-gray-500 dark:text-slate-400 flex-1 truncate pr-2'}>
            {selectedLabel || placeholder}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            {value && onClear && (
              <button
                type="button"
                onClick={handleClear}
                className="text-gray-400 hover:text-gray-600 dark:text-slate-400 dark:hover:text-slate-200 focus:outline-none p-0.5"
                aria-label={`Clear ${label}`}
              >
                <X className="h-4 w-4" />
              </button>
            )}
            <ChevronDown
              className={`h-4 w-4 text-gray-400 dark:text-slate-400 transition-transform shrink-0 ${isOpen ? 'rotate-180' : ''}`}
            />
          </div>
        </button>

        {isOpen && (
          <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-hidden dark:bg-slate-900 dark:border-slate-700">
            {useSearch && (
              <div className="p-2 border-b border-gray-200 dark:border-slate-700">
                <div className="relative">
                  <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 dark:text-slate-400" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={searchPlaceholder}
                    className="w-full pl-8 pr-3 py-2 text-sm border border-gray-200 rounded-md focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            )}

            <div className="overflow-y-auto max-h-48">
              {isLoading ? (
                <div className="p-4 text-center text-sm text-gray-500 dark:text-slate-400">
                  Loading...
                </div>
              ) : filteredOptions.length === 0 ? (
                <div className="p-4 text-center text-sm text-gray-500 dark:text-slate-400">
                  No options found
                </div>
              ) : (
                filteredOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => handleSelect(option.value)}
                    className={`w-full text-left px-3 py-2 text-sm hover:bg-gray-50 dark:hover:bg-slate-800 ${
                      value === option.value ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200' : 'text-gray-900 dark:text-slate-100'
                    }`}
                  >
                    {option.label}
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

