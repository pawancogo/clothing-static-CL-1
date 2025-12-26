'use client';

import Link from 'next/link';
import { useState, useRef, useEffect } from 'react';
import styles from './company-logo.module.css';

interface CompanyLogoProps {
  /**
   * Company name to display
   */
  companyName?: string;
  /**
   * Link href (default: '/')
   */
  href?: string;
  /**
   * Optional className for the container
   */
  className?: string;
  /**
   * Logo variant style
   */
  variant?: 'default' | 'simple';
  /**
   * Maximum width for company name before showing tooltip (default: 200px)
   */
  maxWidth?: number;
}

export function CompanyLogo({
  companyName = 'Indian Clothing',
  href = '/',
  className = '',
  variant = 'default',
  maxWidth = 200,
}: CompanyLogoProps) {
  const logoClass = variant === 'simple' ? styles.companyLogoSimple : styles.companyLogo;
  const textClass = variant === 'simple' ? styles.logoTextSimple : styles.logoText;
  const textRef = useRef<HTMLSpanElement>(null);
  const [showTooltip, setShowTooltip] = useState(false);
  const [needsTooltip, setNeedsTooltip] = useState(false);

  useEffect(() => {
    if (textRef.current) {
      const element = textRef.current;
      const isOverflowing = element.scrollWidth > element.clientWidth;
      setNeedsTooltip(isOverflowing);
    }
  }, [companyName, maxWidth]);

  return (
    <Link 
      href={href} 
      className={`${logoClass} ${className}`}
      onMouseEnter={() => needsTooltip && setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
    >
      <span 
        ref={textRef}
        className={textClass}
        style={{ maxWidth: `${maxWidth}px` }}
      >
        {companyName}
      </span>
      {needsTooltip && showTooltip && (
        <span className={styles.tooltip}>{companyName}</span>
      )}
    </Link>
  );
}

