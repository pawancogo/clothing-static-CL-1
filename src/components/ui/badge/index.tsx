/**
 * Badge Component
 * 
 * A reusable badge component for displaying status, labels, and tags.
 * Framework-agnostic and can be used in any React project.
 * 
 * @example
 * ```tsx
 * <Badge variant="success">Active</Badge>
 * <Badge variant="warning" size="sm">Pending</Badge>
 * <Badge variant="error" size="lg">Rejected</Badge>
 * ```
 */

import React from 'react';

export type BadgeVariant = 
  | 'default'
  | 'success'
  | 'warning'
  | 'error'
  | 'info'
  | 'neutral'
  | 'indigo'
  | 'emerald'
  | 'amber'
  | 'red'
  | 'gray'
  | 'outline'
  | 'secondary';

export type BadgeSize = 'sm' | 'md' | 'lg';

export interface BadgeProps {
  /** The content to display in the badge */
  children: React.ReactNode;
  /** Visual variant of the badge */
  variant?: BadgeVariant;
  /** Size of the badge */
  size?: BadgeSize;
  /** Additional CSS classes */
  className?: string;
  /** Whether to show a ring/border */
  ring?: boolean;
}

const variantStyles: Record<BadgeVariant, { bg: string; text: string; ring?: string }> = {
  default: {
    bg: 'bg-gray-100',
    text: 'text-gray-800',
    ring: 'ring-gray-600/20',
  },
  success: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    ring: 'ring-emerald-600/20',
  },
  warning: {
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    ring: 'ring-amber-600/20',
  },
  error: {
    bg: 'bg-red-50',
    text: 'text-red-700',
    ring: 'ring-red-600/20',
  },
  info: {
    bg: 'bg-indigo-50',
    text: 'text-indigo-700',
    ring: 'ring-indigo-600/20',
  },
  neutral: {
    bg: 'bg-gray-50',
    text: 'text-gray-700',
    ring: 'ring-gray-600/20',
  },
  indigo: {
    bg: 'bg-indigo-50',
    text: 'text-indigo-700',
    ring: 'ring-indigo-600/20',
  },
  emerald: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    ring: 'ring-emerald-600/20',
  },
  amber: {
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    ring: 'ring-amber-600/20',
  },
  red: {
    bg: 'bg-red-50',
    text: 'text-red-700',
    ring: 'ring-red-600/20',
  },
  gray: {
    bg: 'bg-gray-100',
    text: 'text-gray-600',
  },
  outline: {
    bg: 'bg-transparent',
    text: 'text-gray-700',
    ring: 'ring-1 ring-gray-300',
  },
  secondary: {
    bg: 'bg-gray-100',
    text: 'text-gray-700',
    ring: 'ring-gray-300/20',
  },
};

const sizeStyles: Record<BadgeSize, string> = {
  sm: 'px-2 py-0.5 text-xs',
  md: 'px-2.5 py-1 text-xs',
  lg: 'px-3 py-1.5 text-sm',
};

export function Badge({
  children,
  variant = 'default',
  size = 'md',
  className = '',
  ring = false,
}: BadgeProps) {
  const styles = variantStyles[variant] || variantStyles.default;
  const sizeClass = sizeStyles[size];
  const ringClass = ring && styles.ring ? `ring-1 ring-inset ${styles.ring}` : '';

  return (
    <span
      className={`inline-flex items-center rounded-full font-semibold ${styles.bg} ${styles.text} ${sizeClass} ${ringClass} ${className}`}
    >
      {children}
    </span>
  );
}

/**
 * StatusBadge - Convenience component for status values
 */
export interface StatusBadgeProps {
  status: string;
  statusMap?: Record<string, BadgeVariant>;
  size?: BadgeSize;
  className?: string;
}

const defaultStatusMap: Record<string, BadgeVariant> = {
  active: 'success',
  inactive: 'neutral',
  pending: 'warning',
  approved: 'success',
  rejected: 'error',
  suspended: 'error',
  draft: 'neutral',
  published: 'success',
  verified: 'success',
  unverified: 'warning',
};

export function StatusBadge({
  status,
  statusMap = defaultStatusMap,
  size = 'md',
  className = '',
}: StatusBadgeProps) {
  const normalizedStatus = status.toLowerCase().replace(/_/g, ' ');
  const variant = statusMap[status.toLowerCase()] || statusMap[status.toLowerCase().replace(/\s+/g, '')] || 'default';
  const displayText = status.replace(/_/g, ' ');

  return (
    <Badge variant={variant} size={size} className={className}>
      {displayText}
    </Badge>
  );
}

