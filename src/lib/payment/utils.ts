/**
 * Payment Utility Functions
 */

import type { PaymentMethod, PaymentStatus } from '@/types/payment';

/**
 * Format payment method for display
 */
export function formatPaymentMethod(method: PaymentMethod): string {
  const methodMap: Record<PaymentMethod, string> = {
    CASH_ON_DELIVERY: 'Cash on Delivery',
    CREDIT_CARD: 'Credit Card',
    DEBIT_CARD: 'Debit Card',
    UPI: 'UPI',
    NETBANKING: 'Net Banking',
    WALLET: 'Wallet',
    BANK_TRANSFER: 'Bank Transfer',
  };

  return methodMap[method] || method;
}

/**
 * Format payment status for display
 */
export function formatPaymentStatus(status: PaymentStatus): string {
  const statusMap: Record<PaymentStatus, string> = {
    PENDING: 'Pending',
    PAID: 'Paid',
    FAILED: 'Failed',
    REFUNDED: 'Refunded',
    PARTIALLY_REFUNDED: 'Partially Refunded',
  };

  return statusMap[status] || status;
}

/**
 * Get payment status color
 */
export function getPaymentStatusColor(status: PaymentStatus): string {
  const colorMap: Record<PaymentStatus, string> = {
    PENDING: 'yellow',
    PAID: 'green',
    FAILED: 'red',
    REFUNDED: 'gray',
    PARTIALLY_REFUNDED: 'orange',
  };

  return colorMap[status] || 'gray';
}

/**
 * Check if payment method requires gateway integration
 */
export function requiresGateway(method: PaymentMethod): boolean {
  return method !== 'CASH_ON_DELIVERY';
}

/**
 * Validate payment amount
 */
export function validatePaymentAmount(amount: number, currency: string = 'INR'): boolean {
  if (amount <= 0) {
    return false;
  }

  // Minimum amount checks
  const minimums: Record<string, number> = {
    INR: 1, // 1 rupee minimum
    USD: 0.01,
    EUR: 0.01,
  };

  const minimum = minimums[currency] || 0.01;
  return amount >= minimum;
}

/**
 * Format currency amount
 */
export function formatCurrency(amount: number, currency: string = 'INR'): string {
  const formatters: Record<string, Intl.NumberFormat> = {
    INR: new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }),
    USD: new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }),
    EUR: new Intl.NumberFormat('en-EU', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }),
  };

  const formatter = formatters[currency] || formatters.INR;
  return formatter.format(amount);
}

