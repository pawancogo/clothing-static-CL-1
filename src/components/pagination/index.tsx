'use client';

import React from 'react';
import styles from './pagination.module.css';

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  /**
   * Function to create URL for a page number
   * If not provided, uses baseUrl with query params
   */
  createUrl?: (page: number) => string;
  /**
   * Base URL for pagination (used if createUrl not provided)
   */
  baseUrl?: string;
  /**
   * Optional Link component for navigation
   */
  LinkComponent?: React.ComponentType<{ href: string; className?: string; children: React.ReactNode }>;
  /**
   * Optional search params object (used if createUrl not provided)
   */
  searchParams?: Record<string, string>;
  /**
   * Optional className for the container
   */
  className?: string;
  /**
   * Show page numbers (default: true)
   */
  showPageNumbers?: boolean;
}

export function Pagination({ 
  currentPage, 
  totalPages, 
  createUrl,
  baseUrl = '',
  LinkComponent,
  searchParams = {},
  className = '',
  showPageNumbers = true,
}: PaginationProps) {
  const getPageUrl = (page: number): string => {
    if (createUrl) {
      return createUrl(page);
    }
    
    const params = new URLSearchParams(searchParams);
    params.set('page', page.toString());
    return `${baseUrl}?${params.toString()}`;
  };

  if (totalPages <= 1) return null;

  const renderLink = (href: string, className: string, children: React.ReactNode) => {
    if (LinkComponent) {
      return (
        <LinkComponent href={href} className={className}>
          {children}
        </LinkComponent>
      );
    }
    return (
      <a href={href} className={className}>
        {children}
      </a>
    );
  };

  return (
    <div className={`${styles.pagination} ${className}`}>
      {currentPage > 1 && (
        renderLink(
          getPageUrl(currentPage - 1),
          styles.paginationLink,
          'Previous'
        )
      )}
      
      {/* Page Numbers */}
      {showPageNumbers && (
        <div className={styles.paginationPageNumbers}>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
            // Show first page, last page, current page, and pages around current
            if (
              page === 1 ||
              page === totalPages ||
              (page >= currentPage - 1 && page <= currentPage + 1)
            ) {
              return (
                <React.Fragment key={page}>
                  {renderLink(
                    getPageUrl(page),
                    page === currentPage ? `${styles.paginationLink} ${styles.paginationLinkActive}` : styles.paginationLink,
                    page
                  )}
                </React.Fragment>
              );
            } else if (page === currentPage - 2 || page === currentPage + 2) {
              return <span key={page} className={styles.paginationEllipsis}>...</span>;
            }
            return null;
          })}
        </div>
      )}

      {currentPage < totalPages && (
        renderLink(
          getPageUrl(currentPage + 1),
          styles.paginationLink,
          'Next'
        )
      )}
      
      <span className={styles.paginationInfo}>
        Page {currentPage} of {totalPages}
      </span>
    </div>
  );
}

