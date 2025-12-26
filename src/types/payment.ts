/**
 * Generic Payment Types
 * These types are provider-agnostic and can be used with any payment gateway
 */

export type PaymentMethod = 
  | 'CASH_ON_DELIVERY'
  | 'CREDIT_CARD'
  | 'DEBIT_CARD'
  | 'UPI'
  | 'NETBANKING'
  | 'WALLET'
  | 'BANK_TRANSFER';

export type PaymentStatus = 
  | 'PENDING'
  | 'PAID'
  | 'FAILED'
  | 'REFUNDED'
  | 'PARTIALLY_REFUNDED';

export type PaymentGateway = 'razorpay' | 'stripe' | 'payu' | 'cashfree' | 'manual';

/**
 * Payment order creation request
 */
export interface CreatePaymentOrderRequest {
  orderId: string;
  amount: number; // Amount in smallest currency unit (paise for INR)
  currency: string; // ISO currency code (e.g., 'INR')
  method: PaymentMethod;
  customer: {
    id: string;
    name: string;
    email: string;
    phone?: string;
  };
  metadata?: Record<string, any>;
}

/**
 * Payment order response from gateway
 */
export interface PaymentOrderResponse {
  orderId: string; // Gateway order ID
  amount: number;
  currency: string;
  receipt?: string;
  status: 'created' | 'attempted' | 'paid';
  gatewayOrderId: string; // Gateway-specific order ID
  clientOptions?: Record<string, any>; // Options for client-side integration
}

/**
 * Payment verification request
 */
export interface VerifyPaymentRequest {
  paymentId: string; // Gateway payment ID
  orderId: string; // Gateway order ID
  signature?: string; // Gateway signature for verification
  metadata?: Record<string, any>;
}

/**
 * Payment verification response
 */
export interface PaymentVerificationResponse {
  success: boolean;
  paymentId: string;
  orderId: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  transactionId: string;
  gateway: PaymentGateway;
  metadata?: Record<string, any>;
  error?: string;
}

/**
 * Webhook payload (generic structure)
 */
export interface PaymentWebhookPayload {
  event: string; // e.g., 'payment.captured', 'payment.failed'
  payload: {
    id: string; // Payment ID
    order_id?: string; // Order ID
    amount: number;
    currency: string;
    status: string;
    method?: string;
    [key: string]: any; // Gateway-specific fields
  };
  signature?: string; // Webhook signature for verification
}

/**
 * Refund request
 */
export interface RefundRequest {
  paymentId: string; // Original payment ID
  amount?: number; // Partial refund amount (if not provided, full refund)
  reason?: string;
  notes?: string;
}

/**
 * Refund response
 */
export interface RefundResponse {
  success: boolean;
  refundId: string;
  paymentId: string;
  amount: number;
  currency: string;
  status: 'pending' | 'processed' | 'failed';
  transactionId?: string;
  error?: string;
}

/**
 * Payment provider interface
 * All payment providers must implement this interface
 */
export interface PaymentProvider {
  /**
   * Create a payment order
   */
  createOrder(request: CreatePaymentOrderRequest): Promise<PaymentOrderResponse>;

  /**
   * Verify a payment after completion
   */
  verifyPayment(request: VerifyPaymentRequest): Promise<PaymentVerificationResponse>;

  /**
   * Verify webhook signature
   */
  verifyWebhookSignature(payload: string, signature: string): boolean;

  /**
   * Process webhook event
   */
  processWebhook(payload: PaymentWebhookPayload): Promise<PaymentVerificationResponse>;

  /**
   * Initiate refund
   */
  refund(request: RefundRequest): Promise<RefundResponse>;

  /**
   * Get payment status
   */
  getPaymentStatus(paymentId: string): Promise<PaymentVerificationResponse>;

  /**
   * Get gateway name
   */
  getGatewayName(): PaymentGateway;
}

