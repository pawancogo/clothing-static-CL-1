/**
 * Base Payment Provider
 * Abstract base class for all payment providers
 */

import type {
  PaymentProvider,
  CreatePaymentOrderRequest,
  PaymentOrderResponse,
  VerifyPaymentRequest,
  PaymentVerificationResponse,
  PaymentWebhookPayload,
  RefundRequest,
  RefundResponse,
  PaymentGateway,
} from '@/types/payment';

export abstract class BasePaymentProvider implements PaymentProvider {
  abstract getGatewayName(): PaymentGateway;

  abstract createOrder(request: CreatePaymentOrderRequest): Promise<PaymentOrderResponse>;

  abstract verifyPayment(request: VerifyPaymentRequest): Promise<PaymentVerificationResponse>;

  abstract verifyWebhookSignature(payload: string, signature: string): boolean;

  abstract processWebhook(payload: PaymentWebhookPayload): Promise<PaymentVerificationResponse>;

  abstract refund(request: RefundRequest): Promise<RefundResponse>;

  abstract getPaymentStatus(paymentId: string): Promise<PaymentVerificationResponse>;

  /**
   * Convert amount to smallest currency unit
   * INR: rupees to paise (multiply by 100)
   */
  protected toSmallestUnit(amount: number, currency: string = 'INR'): number {
    const multipliers: Record<string, number> = {
      INR: 100,
      USD: 100,
      EUR: 100,
    };
    return Math.round(amount * (multipliers[currency] || 100));
  }

  /**
   * Convert from smallest currency unit
   */
  protected fromSmallestUnit(amount: number, currency: string = 'INR'): number {
    const divisors: Record<string, number> = {
      INR: 100,
      USD: 100,
      EUR: 100,
    };
    return amount / (divisors[currency] || 100);
  }

  /**
   * Map gateway status to our PaymentStatus
   */
  protected mapPaymentStatus(gatewayStatus: string): PaymentVerificationResponse['status'] {
    const statusMap: Record<string, PaymentVerificationResponse['status']> = {
      created: 'PENDING',
      attempted: 'PENDING',
      authorized: 'PENDING',
      captured: 'PAID',
      paid: 'PAID',
      success: 'PAID',
      failed: 'FAILED',
      cancelled: 'FAILED',
      refunded: 'REFUNDED',
      partially_refunded: 'PARTIALLY_REFUNDED',
    };

    return statusMap[gatewayStatus.toLowerCase()] || 'PENDING';
  }
}

