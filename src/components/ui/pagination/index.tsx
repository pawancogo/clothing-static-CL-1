/**
 * Pagination Component
 * 
 * Reusable pagination component for navigating through pages.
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
 * <Pagination
 *   currentPage={1}
 *   totalPages={10}
 *   onPageChange={(page) => {
 *     const params = new URLSearchParams(searchParams.toString());
 *     params.set('page', String(page));
 *     router.push(`?${params.toString()}`);
 *   }}
 * />
 * 
 * // With React Router
 * import { useNavigate, useSearchParams } from 'react-router-dom';
 * 
 * const navigate = useNavigate();
 * const [searchParams] = useSearchParams();
 * 
 * <Pagination
 *   currentPage={1}
 *   totalPages={10}
 *   onPageChange={(page) => {
 *     const params = new URLSearchParams(searchParams.toString());
 *     params.set('page', String(page));
 *     navigate(`?${params.toString()}`);
 *   }}
 * />
 * ```
 */

import React from 'react';
import { CustomSelect } from '@/components/custom-select';

export interface PaginationProps {
  /** Current page number (1-indexed) */
  currentPage: number;
  /** Total number of pages */
  totalPages: number;
  /** Callback when page changes */
  onPageChange: (page: number) => void;
  /** Maximum number of visible page buttons */
  maxVisible?: number;
  /** Additional CSS classes */
  className?: string;
  /** Current items per page (optional) */
  perPage?: number;
  /** Available per-page options */
  perPageOptions?: number[];
  /** Callback when per-page changes */
  onPerPageChange?: (perPage: number) => void;
  /** Total items across all pages */
  totalItems?: number;
}

export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  maxVisible = 5,
  className = '',
  perPage,
  perPageOptions = [10, 15, 25, 50, 100],
  onPerPageChange,
  totalItems,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages: number[] = [];
  const safeCurrentPage = Math.max(1, Math.min(currentPage, totalPages));
  let startPage = Math.max(1, safeCurrentPage - Math.floor(maxVisible / 2));
  let endPage = Math.min(totalPages, startPage + maxVisible - 1);

  if (endPage - startPage < maxVisible - 1) {
    startPage = Math.max(1, endPage - maxVisible + 1);
  }

  for (let i = startPage; i <= endPage; i++) {
    pages.push(i);
  }

  const showPerPageControl = typeof perPage === 'number' && onPerPageChange;

  const showSummary =
    typeof totalItems === 'number' &&
    typeof perPage === 'number' &&
    perPage > 0;

  const startItem =
    showSummary && totalItems > 0
      ? (safeCurrentPage - 1) * perPage + 1
      : totalItems === 0
        ? 0
        : undefined;
  const endItem =
    showSummary && totalItems > 0
      ? Math.min(startItem! + perPage - 1, totalItems)
      : totalItems === 0
        ? 0
        : undefined;

  return (
    <div className={`flex items-center justify-between border-t border-gray-200 bg-white px-4 py-3 sm:px-6 dark:border-slate-800 dark:bg-slate-900 ${className}`}>
      <div className="flex w-full flex-col gap-3 sm:hidden">
        {showSummary && (
          <p className="text-sm text-gray-700 dark:text-slate-300">
            Showing{' '}
            <span className="font-medium text-gray-900 dark:text-slate-100">
              {startItem}
            </span>
            {'–'}
            <span className="font-medium text-gray-900 dark:text-slate-100">
              {endItem}
            </span>{' '}
            of{' '}
            <span className="font-medium text-gray-900 dark:text-slate-100">
              {totalItems?.toLocaleString()}
            </span>{' '}
            results
          </p>
        )}
        <div className="flex flex-1 justify-between">
          {currentPage > 1 && (
            <button
              onClick={() => onPageChange(currentPage - 1)}
              className="relative inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              Previous
            </button>
          )}
          {currentPage < totalPages && (
            <button
              onClick={() => onPageChange(currentPage + 1)}
              className="relative inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              Next
            </button>
          )}
        </div>
        {showPerPageControl && (
          <div className="flex items-center justify-end gap-2 text-sm text-gray-700 dark:text-slate-300">
            <span>Rows per page:</span>
            <CustomSelect
              options={perPageOptions.map(option => ({ value: String(option), label: String(option) }))}
              value={String(perPage)}
              onChange={(value) => onPerPageChange?.(Number(value))}
              className="min-w-[80px]"
            />
          </div>
        )}
      </div>
      <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          {showSummary ? (
            <div className="text-sm text-gray-700 dark:text-slate-300">
              <p>
                Showing{' '}
                <span className="font-medium text-gray-900 dark:text-slate-100">
                  {startItem}
                </span>
                {'–'}
                <span className="font-medium text-gray-900 dark:text-slate-100">
                  {endItem}
                </span>{' '}
                of{' '}
                <span className="font-medium text-gray-900 dark:text-slate-100">
                  {totalItems?.toLocaleString()}
                </span>{' '}
                results
              </p>
              <p className="text-xs text-gray-500 dark:text-slate-400">
                Page {safeCurrentPage} of {totalPages}
              </p>
            </div>
          ) : (
            <p className="text-sm text-gray-700 dark:text-slate-300">
              Showing page{' '}
              <span className="font-medium text-gray-900 dark:text-slate-100">
                {safeCurrentPage}
              </span>{' '}
              of{' '}
              <span className="font-medium text-gray-900 dark:text-slate-100">
                {totalPages}
              </span>
            </p>
          )}
          {showPerPageControl && (
            <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-slate-300">
              <span>Rows per page:</span>
              <CustomSelect
                options={perPageOptions.map(option => ({ value: String(option), label: String(option) }))}
                value={String(perPage)}
                onChange={(value) => onPerPageChange?.(Number(value))}
                className="min-w-[80px]"
              />
            </div>
          )}
        </div>
        <div>
          <nav className="isolate inline-flex -space-x-px rounded-md shadow-sm" aria-label="Pagination">
            {currentPage > 1 && (
              <button
                onClick={() => onPageChange(currentPage - 1)}
                className="relative inline-flex items-center rounded-l-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-slate-400 dark:ring-slate-700 dark:hover:bg-slate-800"
                aria-label="Previous page"
              >
                <span className="sr-only">Previous</span>
                <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path fillRule="evenodd" d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z" clipRule="evenodd" />
                </svg>
              </button>
            )}
            {pages.map((page) => (
              <button
                key={page}
                onClick={() => onPageChange(page)}
                className={`relative inline-flex items-center px-4 py-2 text-sm font-semibold focus:z-20 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900 ${
                  page === currentPage
                    ? 'z-10 bg-indigo-600 text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600'
                    : 'text-gray-900 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:outline-offset-0 dark:text-slate-100 dark:ring-slate-700 dark:hover:bg-slate-800'
                }`}
                aria-label={`Go to page ${page}`}
                aria-current={page === currentPage ? 'page' : undefined}
              >
                {page}
              </button>
            ))}
            {currentPage < totalPages && (
              <button
                onClick={() => onPageChange(currentPage + 1)}
                className="relative inline-flex items-center rounded-r-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-slate-400 dark:ring-slate-700 dark:hover:bg-slate-800"
                aria-label="Next page"
              >
                <span className="sr-only">Next</span>
                <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path fillRule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" clipRule="evenodd" />
                </svg>
              </button>
            )}
          </nav>
        </div>
      </div>
    </div>
  );
}

