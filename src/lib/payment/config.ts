/**
 * Payment Configuration
 * Centralized configuration for payment gateways
 */

export interface PaymentConfig {
  gateway: 'razorpay' | 'stripe' | 'payu' | 'cashfree' | 'manual';
  razorpay?: {
    keyId: string;
    keySecret: string;
    webhookSecret?: string;
  };
  stripe?: {
    publishableKey: string;
    secretKey: string;
    webhookSecret?: string;
  };
  payu?: {
    merchantId: string;
    key: string;
    salt: string;
    webhookSecret?: string;
  };
  cashfree?: {
    appId: string;
    secretKey: string;
    webhookSecret?: string;
  };
  defaultCurrency: string;
  successUrl: string;
  failureUrl: string;
}

/**
 * Get payment configuration from environment variables
 */
export function getPaymentConfig(): PaymentConfig {
  const gateway = (process.env.PAYMENT_GATEWAY || 'razorpay') as PaymentConfig['gateway'];
  
  const config: PaymentConfig = {
    gateway,
    defaultCurrency: process.env.PAYMENT_CURRENCY || 'INR',
    successUrl: process.env.PAYMENT_SUCCESS_URL || `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:4100'}/payment/success`,
    failureUrl: process.env.PAYMENT_FAILURE_URL || `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:4100'}/payment/failure`,
  };

  // Razorpay configuration
  if (gateway === 'razorpay' || !process.env.PAYMENT_GATEWAY) {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    
    if (!keyId || !keySecret) {
      throw new Error('Razorpay credentials not found. Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET');
    }

    config.razorpay = {
      keyId,
      keySecret,
      webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET,
    };
  }

  // Stripe configuration
  if (gateway === 'stripe') {
    const publishableKey = process.env.STRIPE_PUBLISHABLE_KEY;
    const secretKey = process.env.STRIPE_SECRET_KEY;
    
    if (!publishableKey || !secretKey) {
      throw new Error('Stripe credentials not found. Please set STRIPE_PUBLISHABLE_KEY and STRIPE_SECRET_KEY');
    }

    config.stripe = {
      publishableKey,
      secretKey,
      webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
    };
  }

  // PayU configuration
  if (gateway === 'payu') {
    const merchantId = process.env.PAYU_MERCHANT_ID;
    const key = process.env.PAYU_KEY;
    const salt = process.env.PAYU_SALT;
    
    if (!merchantId || !key || !salt) {
      throw new Error('PayU credentials not found. Please set PAYU_MERCHANT_ID, PAYU_KEY, and PAYU_SALT');
    }

    config.payu = {
      merchantId,
      key,
      salt,
      webhookSecret: process.env.PAYU_WEBHOOK_SECRET,
    };
  }

  // Cashfree configuration
  if (gateway === 'cashfree') {
    const appId = process.env.CASHFREE_APP_ID;
    const secretKey = process.env.CASHFREE_SECRET_KEY;
    
    if (!appId || !secretKey) {
      throw new Error('Cashfree credentials not found. Please set CASHFREE_APP_ID and CASHFREE_SECRET_KEY');
    }

    config.cashfree = {
      appId,
      secretKey,
      webhookSecret: process.env.CASHFREE_WEBHOOK_SECRET,
    };
  }

  return config;
}

/**
 * Check if payment gateway is configured
 */
export function isPaymentConfigured(): boolean {
  try {
    getPaymentConfig();
    return true;
  } catch (error) {
    return false;
  }
}

