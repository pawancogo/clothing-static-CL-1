/**
 * Razorpay Payment Provider
 * Implementation of PaymentProvider interface for Razorpay
 */

import Razorpay from 'razorpay';
import crypto from 'crypto';
import { getPaymentConfig } from '../config';
import { BasePaymentProvider } from './base';
import type {
  CreatePaymentOrderRequest,
  PaymentOrderResponse,
  VerifyPaymentRequest,
  PaymentVerificationResponse,
  PaymentWebhookPayload,
  RefundRequest,
  RefundResponse,
  PaymentGateway,
} from '@/types/payment';

export class RazorpayProvider extends BasePaymentProvider {
  private razorpay: Razorpay;
  private config: ReturnType<typeof getPaymentConfig>;

  constructor() {
    super();
    this.config = getPaymentConfig();
    
    if (!this.config.razorpay) {
      throw new Error('Razorpay configuration not found');
    }

    this.razorpay = new Razorpay({
      key_id: this.config.razorpay.keyId,
      key_secret: this.config.razorpay.keySecret,
    });
  }

  getGatewayName(): PaymentGateway {
    return 'razorpay';
  }

  async createOrder(request: CreatePaymentOrderRequest): Promise<PaymentOrderResponse> {
    try {
      // Convert amount to paise (smallest unit for INR)
      const amount = this.toSmallestUnit(request.amount, request.currency);

      const options = {
        amount,
        currency: request.currency,
        receipt: `order_${request.orderId}`,
        notes: {
          orderId: request.orderId,
          customerId: request.customer.id,
          ...request.metadata,
        },
      };

      const razorpayOrder = await this.razorpay.orders.create(options);

      return {
        orderId: request.orderId,
        amount: request.amount,
        currency: request.currency,
        receipt: razorpayOrder.receipt,
        status: 'created',
        gatewayOrderId: razorpayOrder.id,
        clientOptions: {
          key: this.config.razorpay!.keyId,
          amount: razorpayOrder.amount,
          currency: razorpayOrder.currency,
          order_id: razorpayOrder.id,
          name: request.customer.name,
          description: `Order ${request.orderId}`,
          prefill: {
            name: request.customer.name,
            email: request.customer.email,
            contact: request.customer.phone || '',
          },
          theme: {
            color: '#6366f1', // Indigo color
          },
        },
      };
    } catch (error: any) {
      throw new Error(`Failed to create Razorpay order: ${error.message}`);
    }
  }

  async verifyPayment(request: VerifyPaymentRequest): Promise<PaymentVerificationResponse> {
    try {
      const { paymentId, orderId, signature } = request;

      if (!signature) {
        throw new Error('Payment signature is required for verification');
      }

      // Verify signature
      const text = `${orderId}|${paymentId}`;
      const generatedSignature = crypto
        .createHmac('sha256', this.config.razorpay!.keySecret)
        .update(text)
        .digest('hex');

      if (generatedSignature !== signature) {
        return {
          success: false,
          paymentId,
          orderId,
          amount: 0,
          currency: 'INR',
          status: 'FAILED',
          transactionId: paymentId,
          gateway: 'razorpay',
          error: 'Invalid payment signature',
        };
      }

      // Fetch payment details from Razorpay
      const payment = await this.razorpay.payments.fetch(paymentId);

      const amount = this.fromSmallestUnit(
        typeof payment.amount === 'number' ? payment.amount : Number(payment.amount),
        payment.currency || 'INR'
      );
      const status = this.mapPaymentStatus(payment.status);

      return {
        success: status === 'PAID',
        paymentId: payment.id,
        orderId: payment.order_id,
        amount,
        currency: payment.currency,
        status,
        transactionId: payment.id,
        gateway: 'razorpay',
        metadata: {
          method: payment.method,
          bank: payment.bank,
          wallet: payment.wallet,
          vpa: payment.vpa,
          email: payment.email,
          contact: payment.contact,
        },
      };
    } catch (error: any) {
      return {
        success: false,
        paymentId: request.paymentId,
        orderId: request.orderId || '',
        amount: 0,
        currency: 'INR',
        status: 'FAILED',
        transactionId: request.paymentId,
        gateway: 'razorpay',
        error: error.message || 'Payment verification failed',
      };
    }
  }

  verifyWebhookSignature(payload: string, signature: string): boolean {
    try {
      if (!this.config.razorpay?.webhookSecret) {
        console.warn('Razorpay webhook secret not configured, skipping signature verification');
        return true; // Allow if webhook secret is not configured (for development)
      }

      const generatedSignature = crypto
        .createHmac('sha256', this.config.razorpay.webhookSecret)
        .update(payload)
        .digest('hex');

      return generatedSignature === signature;
    } catch (error) {
      console.error('Webhook signature verification error:', error);
      return false;
    }
  }

  async processWebhook(payload: PaymentWebhookPayload): Promise<PaymentVerificationResponse> {
    try {
      const { event, payload: webhookPayload } = payload;

      // Handle payment events
      if (event === 'payment.captured' || event === 'payment.authorized') {
        const payment = await this.razorpay.payments.fetch(webhookPayload.id);
        
        const amount = this.fromSmallestUnit(
          typeof payment.amount === 'number' ? payment.amount : Number(payment.amount),
          payment.currency || 'INR'
        );
        const status = this.mapPaymentStatus(payment.status);

        return {
          success: status === 'PAID',
          paymentId: payment.id,
          orderId: payment.order_id,
          amount,
          currency: payment.currency,
          status,
          transactionId: payment.id,
          gateway: 'razorpay',
          metadata: {
            method: payment.method,
            bank: payment.bank,
            wallet: payment.wallet,
            vpa: payment.vpa,
            email: payment.email,
            contact: payment.contact,
            event,
          },
        };
      }

      if (event === 'payment.failed') {
        return {
          success: false,
          paymentId: webhookPayload.id,
          orderId: webhookPayload.order_id || '',
          amount: this.fromSmallestUnit(webhookPayload.amount, webhookPayload.currency),
          currency: webhookPayload.currency,
          status: 'FAILED',
          transactionId: webhookPayload.id,
          gateway: 'razorpay',
          error: webhookPayload.error_description || 'Payment failed',
          metadata: {
            event,
            error_code: webhookPayload.error_code,
            error_description: webhookPayload.error_description,
          },
        };
      }

      // For other events, fetch payment status
      if (webhookPayload.id) {
        return this.getPaymentStatus(webhookPayload.id);
      }

      throw new Error(`Unhandled webhook event: ${event}`);
    } catch (error: any) {
      throw new Error(`Failed to process webhook: ${error.message}`);
    }
  }

  async refund(request: RefundRequest): Promise<RefundResponse> {
    try {
      const refundOptions: any = {
        payment_id: request.paymentId,
      };

      if (request.amount) {
        refundOptions.amount = this.toSmallestUnit(request.amount, 'INR');
      }

      if (request.notes) {
        refundOptions.notes = {
          reason: request.reason || 'Customer request',
          notes: request.notes,
        };
      }

      const refund = await this.razorpay.payments.refund(request.paymentId, refundOptions);

      return {
        success: refund.status === 'processed',
        refundId: refund.id,
        paymentId: request.paymentId,
        amount: this.fromSmallestUnit(
          typeof refund.amount === 'number' ? refund.amount : Number(refund.amount),
          refund.currency || 'INR'
        ),
        currency: refund.currency || 'INR',
        status: refund.status === 'processed' ? 'processed' : 'pending',
        transactionId: refund.id,
      };
    } catch (error: any) {
      return {
        success: false,
        refundId: '',
        paymentId: request.paymentId,
        amount: request.amount || 0,
        currency: 'INR',
        status: 'failed',
        error: error.message || 'Refund failed',
      };
    }
  }

  async getPaymentStatus(paymentId: string): Promise<PaymentVerificationResponse> {
    try {
      const payment = await this.razorpay.payments.fetch(paymentId);
      
      const amount = this.fromSmallestUnit(
        typeof payment.amount === 'number' ? payment.amount : Number(payment.amount),
        payment.currency || 'INR'
      );
      const status = this.mapPaymentStatus(payment.status);

      return {
        success: status === 'PAID',
        paymentId: payment.id,
        orderId: payment.order_id,
        amount,
        currency: payment.currency,
        status,
        transactionId: payment.id,
        gateway: 'razorpay',
        metadata: {
          method: payment.method,
          bank: payment.bank,
          wallet: payment.wallet,
          vpa: payment.vpa,
          email: payment.email,
          contact: payment.contact,
        },
      };
    } catch (error: any) {
      return {
        success: false,
        paymentId,
        orderId: '',
        amount: 0,
        currency: 'INR',
        status: 'FAILED',
        transactionId: paymentId,
        gateway: 'razorpay',
        error: error.message || 'Failed to fetch payment status',
      };
    }
  }
}

