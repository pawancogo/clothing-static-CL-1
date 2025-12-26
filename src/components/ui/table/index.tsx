/**
 * Table Components
 * 
 * Reusable table components for displaying data in a consistent format.
 * Framework-agnostic and can be used in any React project.
 * 
 * @example
 * ```tsx
 * <Table>
 *   <TableHeader>
 *     <TableRow>
 *       <Th>Name</Th>
 *       <Th>Status</Th>
 *     </TableRow>
 *   </TableHeader>
 *   <TableBody>
 *     <TableRow>
 *       <Td>John Doe</Td>
 *       <Td>Active</Td>
 *     </TableRow>
 *   </TableBody>
 * </Table>
 * ```
 */

import React from 'react';

export interface TableProps {
  children: React.ReactNode;
  className?: string;
}

export function Table({ children, className = '' }: TableProps) {
  return (
    <div className={`overflow-x-auto ${className}`}>
      <table className="min-w-full divide-y divide-gray-200">{children}</table>
    </div>
  );
}

export interface TableHeaderProps {
  children: React.ReactNode;
  className?: string;
}

export function TableHeader({ children, className = '' }: TableHeaderProps) {
  return <thead className={`bg-gray-50 ${className}`}>{children}</thead>;
}

export interface TableBodyProps {
  children: React.ReactNode;
  className?: string;
}

export function TableBody({ children, className = '' }: TableBodyProps) {
  return <tbody className={`divide-y divide-gray-100 bg-white ${className}`}>{children}</tbody>;
}

export interface TableRowProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}

export function TableRow({ children, className = '', onClick }: TableRowProps) {
  const baseClasses = 'align-top';
  const interactiveClasses = onClick ? 'cursor-pointer hover:bg-gray-50' : '';
  
  return (
    <tr className={`${baseClasses} ${interactiveClasses} ${className}`} onClick={onClick}>
      {children}
    </tr>
  );
}

export interface ThProps {
  children: React.ReactNode;
  className?: string;
  align?: 'left' | 'center' | 'right';
  colSpan?: number;
}

export function Th({ children, className = '', align = 'left', colSpan }: ThProps) {
  const alignClasses = {
    left: 'text-left',
    center: 'text-center',
    right: 'text-right',
  };

  return (
    <th
      className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 ${alignClasses[align]} ${className}`}
      colSpan={colSpan}
    >
      {children}
    </th>
  );
}

export interface TdProps {
  children: React.ReactNode;
  className?: string;
  align?: 'left' | 'center' | 'right';
  colSpan?: number;
}

export function Td({ children, className = '', align = 'left', colSpan }: TdProps) {
  const alignClasses = {
    left: 'text-left',
    center: 'text-center',
    right: 'text-right',
  };

  return (
    <td
      className={`px-6 py-4 whitespace-nowrap text-sm ${alignClasses[align]} ${className}`}
      colSpan={colSpan}
    >
      {children}
    </td>
  );
}

// Aliases for backward compatibility
export const TableCell = Td;
export const TableHead = Th;

