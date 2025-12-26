/**
 * Payment Service Factory
 * Creates and returns the appropriate payment provider based on configuration
 */

import { getPaymentConfig } from './config';
import { RazorpayProvider } from './providers/razorpay';
import type { PaymentProvider } from '@/types/payment';

let paymentProviderInstance: PaymentProvider | null = null;

/**
 * Get payment provider instance (singleton)
 */
export function getPaymentProvider(): PaymentProvider {
  if (paymentProviderInstance) {
    return paymentProviderInstance;
  }

  const config = getPaymentConfig();

  switch (config.gateway) {
    case 'razorpay':
      paymentProviderInstance = new RazorpayProvider();
      break;
    
    case 'stripe':
      // TODO: Implement Stripe provider
      throw new Error('Stripe provider not yet implemented');
    
    case 'payu':
      // TODO: Implement PayU provider
      throw new Error('PayU provider not yet implemented');
    
    case 'cashfree':
      // TODO: Implement Cashfree provider
      throw new Error('Cashfree provider not yet implemented');
    
    case 'manual':
      // TODO: Implement manual provider (for COD)
      throw new Error('Manual provider not yet implemented');
    
    default:
      throw new Error(`Unsupported payment gateway: ${config.gateway}`);
  }

  return paymentProviderInstance;
}

/**
 * Check if payment is required for the given method
 */
export function isPaymentRequired(method: string): boolean {
  return method !== 'CASH_ON_DELIVERY';
}

/**
 * Get payment gateway name
 */
export function getPaymentGateway(): string {
  const config = getPaymentConfig();
  return config.gateway;
}

export * from './config';
export * from './providers/base';
export * from './providers/razorpay';

