import React from 'react';
import Link from 'next/link';
import { ChevronRight, Home } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  /**
   * Optional Link component for navigation (e.g., Next.js Link, React Router Link)
   * If not provided, uses Next.js Link
   */
  LinkComponent?: React.ComponentType<{ href: string; className?: string; children: React.ReactNode }>;
  /**
   * Optional className for the container
   */
  className?: string;
  /**
   * Show home icon for first item
   */
  showHome?: boolean;
}

export function Breadcrumbs({ items, LinkComponent, className = '', showHome = true }: BreadcrumbsProps) {
  const LinkComp = LinkComponent || Link;

  return (
    <nav className={`mb-4 sm:mb-6 ${className}`} aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-1 sm:gap-2 text-sm text-gray-600 dark:text-gray-400">
        {items.map((item, index) => (
          <li key={index} className="flex items-center gap-1 sm:gap-2">
            {index > 0 && (
              <ChevronRight className="h-4 w-4 text-gray-400 dark:text-gray-500 flex-shrink-0" aria-hidden="true" />
            )}
            {item.href && index < items.length - 1 ? (
              <LinkComp
                href={item.href}
                className="flex items-center gap-1 hover:text-gray-900 dark:hover:text-white hover:bg-purple-50/50 dark:hover:bg-purple-500/10 rounded px-1.5 py-0.5 transition-all duration-200 no-underline"
              >
                {index === 0 && showHome && <Home className="h-4 w-4" />}
                <span>{item.label}</span>
              </LinkComp>
            ) : (
              <span className={`flex items-center gap-1 ${index === items.length - 1 ? 'text-gray-900 dark:text-white font-medium' : ''}`}>
                {index === 0 && showHome && <Home className="h-4 w-4" />}
                <span>{item.label}</span>
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

