/**
 * ActionButton and ActionLink Components
 * 
 * Reusable components for action buttons and links in tables and lists.
 * Framework-agnostic - accepts a LinkComponent prop for routing.
 * 
 * @example
 * ```tsx
 * // With Next.js Link
 * import Link from 'next/link';
 * <ActionLink href="/users/123" LinkComponent={Link}>View</ActionLink>
 * 
 * // With React Router
 * import { Link } from 'react-router-dom';
 * <ActionLink href="/users/123" LinkComponent={Link}>View</ActionLink>
 * 
 * // Plain anchor
 * <ActionLink href="/users/123">View</ActionLink>
 * 
 * // Button
 * <ActionButton onClick={() => handleDelete()}>Delete</ActionButton>
 * ```
 */

import React from 'react';

export interface ActionLinkProps {
  /** The URL to navigate to */
  href: string;
  /** The content to display */
  children: React.ReactNode;
  /** Optional Link component (Next.js Link, React Router Link, etc.) */
  LinkComponent?: React.ComponentType<{ href: string; className?: string; children?: React.ReactNode }>;
  /** Variant style */
  variant?: 'primary' | 'secondary' | 'danger';
  /** Additional CSS classes */
  className?: string;
}

export function ActionLink({
  href,
  children,
  LinkComponent,
  variant = 'primary',
  className = '',
}: ActionLinkProps) {
  const variantClasses = {
    primary: 'text-indigo-600 hover:text-indigo-500',
    secondary: 'text-gray-600 hover:text-gray-900',
    danger: 'text-red-600 hover:text-red-500',
  };

  const baseClasses = `text-sm font-medium ${variantClasses[variant]} ${className}`;

  if (LinkComponent) {
    return (
      <LinkComponent href={href} className={baseClasses}>
        {children}
      </LinkComponent>
    );
  }

  return (
    <a href={href} className={baseClasses}>
      {children}
    </a>
  );
}

export interface ActionButtonProps {
  /** Click handler */
  onClick: () => void;
  /** The content to display */
  children: React.ReactNode;
  /** Variant style */
  variant?: 'primary' | 'secondary' | 'danger';
  /** Additional CSS classes */
  className?: string;
  /** Disabled state */
  disabled?: boolean;
  /** Button type */
  type?: 'button' | 'submit' | 'reset';
}

export function ActionButton({
  onClick,
  children,
  variant = 'primary',
  className = '',
  disabled = false,
  type = 'button',
}: ActionButtonProps) {
  const variantClasses = {
    primary: 'text-indigo-600 hover:text-indigo-500 disabled:text-gray-400',
    secondary: 'text-gray-600 hover:text-gray-900 disabled:text-gray-400',
    danger: 'text-red-600 hover:text-red-500 disabled:text-gray-400',
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`text-sm font-medium ${variantClasses[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

/**
 * ActionGroup - Container for multiple action buttons/links
 */
export interface ActionGroupProps {
  children: React.ReactNode;
  className?: string;
  gap?: 'sm' | 'md' | 'lg';
}

export function ActionGroup({ children, className = '', gap = 'md' }: ActionGroupProps) {
  const gapClasses = {
    sm: 'gap-1',
    md: 'gap-2',
    lg: 'gap-3',
  };

  return (
    <div className={`flex ${gapClasses[gap]} ${className}`}>
      {children}
    </div>
  );
}

