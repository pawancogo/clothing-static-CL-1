/**
 * CommonFilters Component
 * 
 * Reusable filter component for search and status filtering.
 * Framework-agnostic - accepts callbacks instead of using router directly.
 * 
 * @example
 * ```tsx
 * // With Next.js
 * import { useRouter, useSearchParams } from 'next/navigation';
 * 
 * const router = useRouter();
 * const searchParams = useSearchParams();
 * 
 * <CommonFilters
 *   total={100}
 *   searchValue={searchParams.get('q') || ''}
 *   statusValue={searchParams.get('status') || ''}
 *   onFilter={(params) => {
 *     const url = new URLSearchParams(params);
 *     router.push(`?${url.toString()}`);
 *   }}
 *   onReset={() => router.push('?page=1')}
 * />
 * 
 * // With React Router
 * import { useNavigate, useSearchParams } from 'react-router-dom';
 * 
 * const navigate = useNavigate();
 * const [searchParams] = useSearchParams();
 * 
 * <CommonFilters
 *   total={100}
 *   searchValue={searchParams.get('q') || ''}
 *   onFilter={(params) => {
 *     const url = new URLSearchParams(params);
 *     navigate(`?${url.toString()}`);
 *   }}
 * />
 * ```
 */

'use client';

import React, { useState, useEffect, FormEvent } from 'react';
import { Clock, Save, Star, Trash2, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export interface FilterOption {
  value: string;
  label: string;
}

export type FilterParams = Record<string, string | undefined>;

interface SavedFilter {
  id: string;
  name: string;
  params: FilterParams;
  createdAt: string;
}

export interface CommonFiltersProps {
  /** Total number of results */
  total: number;
  /** Current search value */
  searchValue?: string;
  /** Current status filter value */
  statusValue?: string;
  /** Current secondary filter value */
  secondaryValue?: string;
  /** Placeholder for search input */
  searchPlaceholder?: string;
  /** Status filter options */
  statusOptions?: FilterOption[];
  /** Status filter label */
  statusLabel?: string;
  /** Whether to show status filter */
  showStatusFilter?: boolean;
  /** Secondary filter options */
  secondaryOptions?: FilterOption[];
  /** Secondary filter label */
  secondaryLabel?: string;
  /** Whether to show secondary filter */
  showSecondaryFilter?: boolean;
  /** Show a date range filter */
  showDateRange?: boolean;
  /** Current date range */
  dateRangeValue?: { from?: string; to?: string };
  /** Key used to persist saved filters */
  savedFiltersKey?: string;
  /** Label for saved filters dropdown */
  savedFiltersLabel?: string;
  /** Callback when filters are applied */
  onFilter: (params: FilterParams) => void;
  /** Callback when filters are reset */
  onReset?: () => void;
  /** Results per page (for display) */
  resultsPerPage?: number;
  /** Additional CSS classes */
  className?: string;
  children?: React.ReactNode;
}

export function CommonFilters({
  total,
  searchValue = '',
  statusValue = '',
  secondaryValue = '',
  searchPlaceholder = 'Search...',
  statusOptions = [],
  statusLabel = 'Status',
  showStatusFilter = false,
  secondaryOptions = [],
  secondaryLabel = 'Stage',
  showSecondaryFilter = false,
  showDateRange = false,
  dateRangeValue,
  savedFiltersKey,
  savedFiltersLabel = 'Saved views',
  onFilter,
  onReset,
  resultsPerPage = 15,
  className = '',
  children,
}: CommonFiltersProps) {
  const [search, setSearch] = useState(searchValue);
  const [status, setStatus] = useState(statusValue);
  const [secondary, setSecondary] = useState(secondaryValue);
  const [dateFrom, setDateFrom] = useState(dateRangeValue?.from || '');
  const [dateTo, setDateTo] = useState(dateRangeValue?.to || '');
  const [savedFilters, setSavedFilters] = useState<SavedFilter[]>([]);
  const [selectedPreset, setSelectedPreset] = useState('');

  // Sync state with props when URL changes
  useEffect(() => {
    setSearch(searchValue);
  }, [searchValue]);

  useEffect(() => {
    setStatus(statusValue);
  }, [statusValue]);

  useEffect(() => {
    setSecondary(secondaryValue);
  }, [secondaryValue]);

  useEffect(() => {
    setDateFrom(dateRangeValue?.from || '');
    setDateTo(dateRangeValue?.to || '');
  }, [dateRangeValue?.from, dateRangeValue?.to]);

  useEffect(() => {
    if (!savedFiltersKey) return;
    try {
      const stored = localStorage.getItem(`admin-filters-${savedFiltersKey}`);
      if (stored) {
        setSavedFilters(JSON.parse(stored));
      }
    } catch (error) {
      console.error('Failed to load saved filters', error);
    }
  }, [savedFiltersKey]);

  const persistFilters = (next: SavedFilter[]) => {
    if (!savedFiltersKey) return;
    setSavedFilters(next);
    localStorage.setItem(`admin-filters-${savedFiltersKey}`, JSON.stringify(next));
  };

  const buildParams = (overrides?: FilterParams) => {
    const params: FilterParams = {};
    if (search.trim()) params.q = search.trim();
    if (status) params.status = status;
    if (secondary) params.stage = secondary;
    if (showDateRange && dateFrom) params.dateFrom = dateFrom;
    if (showDateRange && dateTo) params.dateTo = dateTo;
    return { ...params, ...overrides };
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onFilter(buildParams());
  };

  const handleReset = () => {
    setSearch('');
    setStatus('');
    setSecondary('');
    setDateFrom('');
    setDateTo('');
    if (onReset) {
      onReset();
    } else {
      onFilter({ page: '1' });
    }
  };

  const hasFilters = search || status || secondary || dateFrom || dateTo;

  const handleSaveFilter = () => {
    if (!savedFiltersKey) return;
    const params = buildParams();
    if (Object.keys(params).length === 0) {
      alert('Add at least one filter before saving.');
      return;
    }
    const name = window.prompt('Name this view');
    if (!name) return;
    const newFilter: SavedFilter = {
      id: crypto.randomUUID(),
      name,
      params,
      createdAt: new Date().toISOString(),
    };
    const next = [newFilter, ...savedFilters].slice(0, 20);
    persistFilters(next);
    setSelectedPreset(newFilter.id);
  };

  const applySavedFilter = (filterId: string) => {
    const preset = savedFilters.find((f) => f.id === filterId);
    if (!preset) return;
    setSearch(preset.params.q || '');
    setStatus(preset.params.status || '');
    setSecondary(preset.params.stage || '');
    setDateFrom(preset.params.dateFrom || '');
    setDateTo(preset.params.dateTo || '');
    onFilter(preset.params);
  };

  const deleteSavedFilter = (filterId: string) => {
    const next = savedFilters.filter((f) => f.id !== filterId);
    persistFilters(next);
    if (selectedPreset === filterId) {
      setSelectedPreset('');
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`rounded-2xl border border-gray-200 bg-white/80 p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/50 ${className}`}
    >
      <div className="grid gap-4 lg:grid-cols-[repeat(auto-fit,minmax(220px,1fr))]">
        <div className="flex flex-col gap-1">
          <label htmlFor="search" className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500 dark:text-slate-400">
            Search
          </label>
          <Input
            id="search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={searchPlaceholder}
            inputMode="search"
            autoComplete="off"
            showClearButton={true}
            containerClassName="w-full"
          />
        </div>

        {showStatusFilter && statusOptions.length > 0 && (
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500 dark:text-slate-400">
              {statusLabel}
            </label>
            <Select
              value={status || '__all__'}
              onValueChange={(newStatus) => {
                const actualStatus = newStatus === '__all__' ? '' : newStatus;
                setStatus(actualStatus);
                const params: { q?: string; status?: string; stage?: string } = {};
                if (search.trim()) params.q = search.trim();
                if (actualStatus) params.status = actualStatus;
                if (secondary) params.stage = secondary;
                onFilter(params);
              }}
            >
              <SelectTrigger value={status || '__all__'} onClear={() => {
                setStatus('');
                const params: { q?: string; status?: string; stage?: string } = {};
                if (search.trim()) params.q = search.trim();
                if (secondary) params.stage = secondary;
                onFilter(params);
              }}>
                <SelectValue placeholder={`All ${statusLabel}`} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">All {statusLabel}</SelectItem>
                {statusOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {showSecondaryFilter && secondaryOptions.length > 0 && (
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500 dark:text-slate-400">
              {secondaryLabel}
            </label>
            <Select
              value={secondary || '__all__'}
              onValueChange={(newSecondary) => {
                const actualSecondary = newSecondary === '__all__' ? '' : newSecondary;
                setSecondary(actualSecondary);
                const params: { q?: string; status?: string; stage?: string } = {};
                if (search.trim()) params.q = search.trim();
                if (status) params.status = status;
                if (actualSecondary) params.stage = actualSecondary;
                onFilter(params);
              }}
            >
              <SelectTrigger value={secondary || '__all__'} onClear={() => {
                setSecondary('');
                const params: { q?: string; status?: string; stage?: string } = {};
                if (search.trim()) params.q = search.trim();
                if (status) params.status = status;
                onFilter(params);
              }}>
                <SelectValue placeholder={`All ${secondaryLabel}`} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">All {secondaryLabel}</SelectItem>
                {secondaryOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {showDateRange && (
          <div className="flex flex-col gap-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <label htmlFor="dateFrom" className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500 dark:text-slate-400">
                  From
                </label>
                <Input
                  id="dateFrom"
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  max={dateTo || undefined}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="dateTo" className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500 dark:text-slate-400">
                  To
                </label>
                <Input
                  id="dateTo"
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  min={dateFrom || undefined}
                />
              </div>
            </div>
          </div>
        )}

        {children}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-gray-100 pt-4 dark:border-slate-800">
        <Button type="submit">Apply</Button>
        <Button type="button" onClick={handleReset} variant="outline" disabled={!hasFilters}>
          Reset
        </Button>
        {savedFiltersKey && (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleSaveFilter}
              className="flex items-center gap-1"
            >
              <Save className="h-3.5 w-3.5" />
              Save view
            </Button>
            {savedFilters.length > 0 && (
              <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-2 py-1 dark:border-slate-800 dark:bg-slate-900">
                <Star className="h-4 w-4 text-amber-500" />
                <Select
                  value={selectedPreset || '__none__'}
                  onValueChange={(nextId) => {
                    const actualId = nextId === '__none__' ? '' : nextId;
                    setSelectedPreset(actualId);
                    if (actualId) applySavedFilter(actualId);
                  }}
                >
                  <SelectTrigger className="h-auto border-0 bg-transparent shadow-none focus:ring-0">
                    <SelectValue placeholder="Saved views" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">Saved views</SelectItem>
                    {savedFilters.map((preset) => (
                      <SelectItem key={preset.id} value={preset.id}>
                        {preset.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedPreset && (
                  <button
                    type="button"
                    className="text-gray-400 hover:text-red-500"
                    onClick={() => deleteSavedFilter(selectedPreset)}
                    aria-label="Delete saved filter"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
      
      {/* Total count display */}
      <div className="mt-4 flex items-center justify-between border-t border-gray-200 pt-4 dark:border-slate-800">
        <div className="text-sm text-gray-600 dark:text-slate-400">
          <span className="font-medium text-gray-900 dark:text-slate-100">{total.toLocaleString()}</span>
          {' '}result{total !== 1 ? 's' : ''} total
        </div>
        {children}
      </div>
    </form>
  );
}

