/**
 * DataTable Component
 * 
 * A comprehensive data table component that combines filters, table, and pagination.
 * Framework-agnostic and highly reusable.
 * 
 * @example
 * ```tsx
 * <DataTable
 *   data={users}
 *   columns={[
 *     { key: 'name', label: 'Name', render: (user) => user.name },
 *     { key: 'email', label: 'Email', render: (user) => user.email },
 *     { key: 'status', label: 'Status', render: (user) => <Badge>{user.status}</Badge> },
 *   ]}
 *   total={100}
 *   currentPage={1}
 *   totalPages={10}
 *   onPageChange={(page) => handlePageChange(page)}
 *   onFilter={(params) => handleFilter(params)}
 *   emptyMessage="No users found"
 * />
 * ```
 */

import React from 'react';
import { CommonFilters, FilterOption } from '../filters';
import { Pagination } from '../pagination';
import { Table, TableHeader, TableBody, TableRow, Th, Td } from '../table';
import { EmptyState } from '../empty-state';

export interface DataTableColumn<T> {
  /** Unique key for the column */
  key: string;
  /** Column header label */
  label: string;
  /** Render function for the cell content */
  render: (item: T, index: number) => React.ReactNode;
  /** Column alignment */
  align?: 'left' | 'center' | 'right';
  /** Whether column is sortable */
  sortable?: boolean;
  /** Optional header render function */
  headerRender?: () => React.ReactNode;
}

export interface DataTableProps<T> {
  /** Array of data items */
  data: T[];
  /** Column definitions */
  columns: DataTableColumn<T>[];
  /** Total number of items (for pagination) */
  total: number;
  /** Current page number */
  currentPage: number;
  /** Total number of pages */
  totalPages: number;
  /** Callback when page changes */
  onPageChange: (page: number) => void;
  /** Callback when filters are applied */
  onFilter: (params: { q?: string; status?: string; stage?: string }) => void;
  /** Callback when filters are reset */
  onReset?: () => void;
  /** Current search value */
  searchValue?: string;
  /** Current status filter value */
  statusValue?: string;
  /** Current secondary filter value */
  secondaryValue?: string;
  /** Search placeholder */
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
  /** Message to show when no data */
  emptyMessage?: string;
  /** Description to show when no data */
  emptyDescription?: string;
  /** Results per page */
  resultsPerPage?: number;
  /** Additional CSS classes for table container */
  className?: string;
  /** Optional row click handler */
  onRowClick?: (item: T, index: number) => void;
  /** Optional actions column */
  actions?: (item: T, index: number) => React.ReactNode;
}

export function DataTable<T>({
  data,
  columns,
  total,
  currentPage,
  totalPages,
  onPageChange,
  onFilter,
  onReset,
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
  emptyMessage = 'No data found',
  emptyDescription,
  resultsPerPage = 15,
  className = '',
  onRowClick,
  actions,
}: DataTableProps<T>) {
  return (
    <div className={`space-y-6 ${className}`}>
      <CommonFilters
        total={total}
        searchValue={searchValue}
        statusValue={statusValue}
        secondaryValue={secondaryValue}
        searchPlaceholder={searchPlaceholder}
        statusOptions={statusOptions}
        statusLabel={statusLabel}
        showStatusFilter={showStatusFilter}
        secondaryOptions={secondaryOptions}
        secondaryLabel={secondaryLabel}
        showSecondaryFilter={showSecondaryFilter}
        onFilter={onFilter}
        onReset={onReset}
        resultsPerPage={resultsPerPage}
      />

      <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((column) => (
                <Th key={column.key} align={column.align}>
                  {column.headerRender ? column.headerRender() : column.label}
                </Th>
              ))}
              {actions && (
                <Th>
                  <span className="sr-only">Actions</span>
                </Th>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.length === 0 ? (
              <EmptyState
                message={emptyMessage}
                description={emptyDescription}
                colSpan={columns.length + (actions ? 1 : 0)}
              />
            ) : (
              data.map((item, index) => (
                <TableRow
                  key={index}
                  onClick={onRowClick ? () => onRowClick(item, index) : undefined}
                >
                  {columns.map((column) => (
                    <Td key={column.key} align={column.align}>
                      {column.render(item, index)}
                    </Td>
                  ))}
                  {actions && (
                    <Td>
                      {actions(item, index)}
                    </Td>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        {data.length > 0 && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={onPageChange}
          />
        )}
      </div>
    </div>
  );
}

