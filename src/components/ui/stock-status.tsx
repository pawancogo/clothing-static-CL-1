'use client';

/**
 * StockStatus Component
 * 
 * Displays relative stock indicators from API
 * Never calculates stock on client side - all data comes from API
 */

export interface StockStatusData {
  status: 'in_stock' | 'low_stock' | 'only_x_left' | 'out_of_stock';
  message: string;
  availableQuantity?: number;
}

interface StockStatusProps {
  stockStatus: StockStatusData;
  className?: string;
  showIcon?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function StockStatus({ 
  stockStatus, 
  className = '',
  showIcon = false,
  size = 'md'
}: StockStatusProps) {
  const sizeClasses = {
    sm: 'text-[10px] px-1.5 py-0.5',
    md: 'text-xs px-2 py-1',
    lg: 'text-sm px-3 py-1.5'
  };

  const getStatusStyles = () => {
    switch (stockStatus.status) {
      case 'out_of_stock':
        return 'text-red-600 bg-red-50 border-red-100';
      case 'only_x_left':
        return 'text-orange-600 bg-orange-50 border-orange-100 font-semibold';
      case 'low_stock':
        return 'text-yellow-600 bg-yellow-50 border-yellow-100';
      case 'in_stock':
        return 'text-green-600 bg-green-50 border-green-100';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-100';
    }
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-medium ${getStatusStyles()} ${sizeClasses[size]} ${className}`}
    >
      {showIcon && stockStatus.status === 'out_of_stock' && (
        <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
        </svg>
      )}
      {showIcon && stockStatus.status !== 'out_of_stock' && (
        <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
        </svg>
      )}
      {stockStatus.message}
    </span>
  );
}


