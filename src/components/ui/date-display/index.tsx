/**
 * DateDisplay Component
 * 
 * Reusable components for displaying dates in various formats.
 * Framework-agnostic and can be used in any React project.
 * 
 * @example
 * ```tsx
 * <DateDisplay date={new Date()} />
 * <DateDisplay date={new Date()} showTimeAgo />
 * <TimeAgo date={new Date()} />
 * ```
 */

import React from 'react';

export interface DateDisplayProps {
  /** The date to display */
  date: Date | string | number;
  /** Format options for Intl.DateTimeFormat */
  formatOptions?: Intl.DateTimeFormatOptions;
  /** Locale for formatting (default: 'en') */
  locale?: string;
  /** Additional CSS classes */
  className?: string;
  /** Whether to show time ago below the date */
  showTimeAgo?: boolean;
  /** Whether to show time */
  showTime?: boolean;
}

const defaultFormatOptions: Intl.DateTimeFormatOptions = {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
};

const defaultFormatOptionsWithTime: Intl.DateTimeFormatOptions = {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
};

export function DateDisplay({
  date,
  formatOptions,
  locale = 'en',
  className = '',
  showTimeAgo = false,
  showTime = false,
}: DateDisplayProps) {
  const dateObj = typeof date === 'string' || typeof date === 'number' 
    ? new Date(date) 
    : date;

  if (isNaN(dateObj.getTime())) {
    return <span className={className}>Invalid date</span>;
  }

  const options = formatOptions || (showTime ? defaultFormatOptionsWithTime : defaultFormatOptions);
  const formatted = new Intl.DateTimeFormat(locale, options).format(dateObj);

  return (
    <div className={className}>
      <p className="text-sm text-gray-600">{formatted}</p>
      {showTimeAgo && (
        <p className="text-xs text-gray-400">
          <TimeAgo date={dateObj} />
        </p>
      )}
    </div>
  );
}

export interface TimeAgoProps {
  /** The date to calculate time ago from */
  date: Date | string | number;
  /** Locale for formatting (default: 'en') */
  locale?: string;
  /** Additional CSS classes */
  className?: string;
}

export function TimeAgo({ date, locale = 'en', className = '' }: TimeAgoProps) {
  const dateObj = typeof date === 'string' || typeof date === 'number' 
    ? new Date(date) 
    : date;

  if (isNaN(dateObj.getTime())) {
    return <span className={className}>Invalid date</span>;
  }

  const formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const now = new Date();
  const diffInSeconds = Math.floor((dateObj.getTime() - now.getTime()) / 1000);

  const intervals = [
    { unit: 'year' as const, seconds: 31536000 },
    { unit: 'month' as const, seconds: 2592000 },
    { unit: 'week' as const, seconds: 604800 },
    { unit: 'day' as const, seconds: 86400 },
    { unit: 'hour' as const, seconds: 3600 },
    { unit: 'minute' as const, seconds: 60 },
  ];

  for (const { unit, seconds } of intervals) {
    const interval = Math.floor(Math.abs(diffInSeconds) / seconds);
    if (interval >= 1) {
      return (
        <span className={className}>
          {formatter.format(diffInSeconds > 0 ? interval : -interval, unit)}
        </span>
      );
    }
  }

  return <span className={className}>{formatter.format(0, 'second')}</span>;
}

/**
 * DateTimeDisplay - Convenience component for displaying date with time
 */
export interface DateTimeDisplayProps {
  date: Date | string | number;
  locale?: string;
  className?: string;
  showTimeAgo?: boolean;
}

export function DateTimeDisplay({
  date,
  locale = 'en',
  className = '',
  showTimeAgo = false,
}: DateTimeDisplayProps) {
  return (
    <DateDisplay
      date={date}
      formatOptions={defaultFormatOptionsWithTime}
      locale={locale}
      className={className}
      showTimeAgo={showTimeAgo}
      showTime={true}
    />
  );
}

