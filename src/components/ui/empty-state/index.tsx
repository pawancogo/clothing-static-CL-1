/**
 * EmptyState Component
 * 
 * Reusable component for displaying empty states in lists and tables.
 * Framework-agnostic and can be used in any React project.
 * 
 * @example
 * ```tsx
 * <EmptyState
 *   message="No users found"
 *   description="Try adjusting your search filters"
 * />
 * 
 * <EmptyState
 *   message="No data"
 *   icon={<Icon />}
 *   action={<Button>Create New</Button>}
 * />
 * ```
 */

import React from 'react';

export interface EmptyStateProps {
  /** Main message to display */
  message: string;
  /** Optional description text */
  description?: string;
  /** Optional icon or image */
  icon?: React.ReactNode;
  /** Optional action button or link */
  action?: React.ReactNode;
  /** Number of columns to span (for table cells) */
  colSpan?: number;
  /** Additional CSS classes */
  className?: string;
}

export function EmptyState({
  message,
  description,
  icon,
  action,
  colSpan,
  className = '',
}: EmptyStateProps) {
  const content = (
    <div className={`py-10 text-center ${className}`}>
      {icon && <div className="mb-4 flex justify-center">{icon}</div>}
      <p className="text-sm font-medium text-gray-900">{message}</p>
      {description && <p className="mt-1 text-sm text-gray-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );

  if (colSpan) {
    return (
      <tr>
        <td colSpan={colSpan} className="px-6">
          {content}
        </td>
      </tr>
    );
  }

  return content;
}

