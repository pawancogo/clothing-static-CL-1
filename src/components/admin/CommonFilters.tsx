/**
 * Next.js-specific wrapper for CommonFilters
 * This maintains backward compatibility while using the framework-agnostic component
 */

'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { CommonFilters as BaseCommonFilters, FilterOption, FilterParams } from '../ui/filters';

interface CommonFiltersProps {
  total: number;
  searchPlaceholder?: string;
  statusOptions?: FilterOption[];
  statusLabel?: string;
  showStatusFilter?: boolean;
  secondaryOptions?: FilterOption[];
  secondaryLabel?: string;
  showSecondaryFilter?: boolean;
  secondaryParamName?: string; // Custom parameter name for secondary filter (default: 'stage')
  additionalParams?: Record<string, string>; // Additional URL params to preserve
  showDateRange?: boolean;
  dateRangeValue?: { from?: string; to?: string };
  savedFiltersKey?: string;
  savedFiltersLabel?: string;
  // Backward compatibility props (ignored - values read from URL instead)
  searchValue?: string;
  statusValue?: string;
  secondaryValue?: string;
  onReset?: () => void;
  resultsPerPage?: number;
  children?: React.ReactNode;
}

export function CommonFilters({
  secondaryParamName = 'stage',
  additionalParams = {},
  children,
  ...props
}: CommonFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const filterKeys = ['q', 'status', 'stage', secondaryParamName, 'dateFrom', 'dateTo', 'page'];

  const handleFilter = (params: FilterParams) => {
    const urlParams = new URLSearchParams();
    
    // Preserve existing params (except q, status, stage, and page)
    searchParams.forEach((value, key) => {
      if (!filterKeys.includes(key)) {
        urlParams.set(key, value);
      }
    });
    
    // Add new filter params
    Object.entries(params).forEach(([key, value]) => {
      if (!value) {
        return;
      }
      if (key === 'stage') {
        urlParams.set(secondaryParamName, value);
      } else {
        urlParams.set(key, value);
      }
    });
    
    // Add additional params
    Object.entries(additionalParams).forEach(([key, value]) => {
      if (value) urlParams.set(key, value);
    });
    
    urlParams.set('page', '1'); // Reset to first page on filter
    router.push(`?${urlParams.toString()}`);
  };

  const handleReset = () => {
    const urlParams = new URLSearchParams();
    // Preserve additional params on reset (like 'type' for finance page)
    Object.entries(additionalParams).forEach(([key, value]) => {
      if (value) urlParams.set(key, value);
    });
    // Preserve other non-filter params
    searchParams.forEach((value, key) => {
      if (!filterKeys.includes(key) && !additionalParams[key]) {
        urlParams.set(key, value);
      }
    });
    urlParams.set('page', '1');
    router.push(`?${urlParams.toString()}`);
  };

  // Extract and ignore props that should come from URL (for backward compatibility)
  const {
    searchValue: _searchValue,
    statusValue: _statusValue,
    secondaryValue: _secondaryValue,
    onReset: _onReset,
    ...restProps
  } = props;

  return (
    <BaseCommonFilters
      {...restProps}
      searchValue={searchParams.get('q') || ''}
      statusValue={searchParams.get('status') || ''}
      secondaryValue={searchParams.get(secondaryParamName) || ''}
      dateRangeValue={{
        from: searchParams.get('dateFrom') || undefined,
        to: searchParams.get('dateTo') || undefined,
      }}
      onFilter={handleFilter}
      onReset={handleReset}
    >
      {children}
    </BaseCommonFilters>
  );
}
