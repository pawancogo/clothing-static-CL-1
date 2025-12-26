/**
 * Order Service - Order placement business logic
 * 
 * Handles order creation, validation, and email notifications
 * Uses generic validation and error handling from core module
 */

import { emailService, type OrderData, type EmailResult } from './email-service';
import { cartService, type CartItem } from './cart-service';
import { BaseService } from '@/core/services/base-service';
import { Validator, Validators } from '@/core/validation/validator';
import type { Result } from '@/core/types';

export interface ShippingAddress {
  fullName: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface OrderFormData {
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  shippingAddress: ShippingAddress;
  deliveryInstructions?: string;
  additionalInfo?: string;
}

export interface OrderResult {
  success: boolean;
  orderNumber?: string;
  error?: string;
}

export interface IOrderService {
  validateOrderForm(data: OrderFormData): { valid: boolean; errors: string[] };
  placeOrder(
    formData: OrderFormData,
    cart: CartItem[],
    orgEmail?: string
  ): Promise<OrderResult>;
  generateOrderNumber(): string;
  calculateOrderTotals(cart: CartItem[]): {
    subtotal: number;
    discount: number;
    shipping: number;
    tax: number;
    total: number;
  };
}

/**
 * Order service implementation
 * 
 * Extends BaseService for common functionality
 */
export class OrderService extends BaseService implements IOrderService {
  private validator: Validator<OrderFormData>;

  constructor() {
    super();
    // Setup reusable validator
    this.validator = new Validator<OrderFormData>()
      .addRule('customerName', Validators.required())
      .addRule('customerEmail', Validators.email());
    
    // Validate shipping address fields
    this.validator
      .addRule('shippingAddress.fullName' as any, Validators.required())
      .addRule('shippingAddress.phone' as any, Validators.required())
      .addRule('shippingAddress.address' as any, Validators.required())
      .addRule('shippingAddress.city' as any, Validators.required())
      .addRule('shippingAddress.state' as any, Validators.required())
      .addRule('shippingAddress.postalCode' as any, Validators.required())
      .addRule('shippingAddress.country' as any, Validators.required());
  }

  /**
   * Validate order form data using generic validator
   */
  validateOrderForm(data: OrderFormData): { valid: boolean; errors: string[] } {
    // Manual validation for nested shipping address
    const errors: string[] = [];
    
    if (!data.customerName || data.customerName.trim().length === 0) {
      errors.push('Customer name is required');
    }

    if (!data.customerEmail || data.customerEmail.trim().length === 0) {
      errors.push('Customer email is required');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.customerEmail)) {
      errors.push('Invalid email format');
    }

    const address = data.shippingAddress;
    if (!address.fullName || address.fullName.trim().length === 0) {
      errors.push('Shipping name is required');
    }
    if (!address.phone || address.phone.trim().length === 0) {
      errors.push('Shipping phone is required');
    }
    if (!address.address || address.address.trim().length === 0) {
      errors.push('Shipping address is required');
    }
    if (!address.city || address.city.trim().length === 0) {
      errors.push('City is required');
    }
    if (!address.state || address.state.trim().length === 0) {
      errors.push('State is required');
    }
    if (!address.postalCode || address.postalCode.trim().length === 0) {
      errors.push('Postal code is required');
    }
    if (!address.country || address.country.trim().length === 0) {
      errors.push('Country is required');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Calculate order totals
   */
  calculateOrderTotals(cart: CartItem[]): {
    subtotal: number;
    discount: number;
    shipping: number;
    tax: number;
    total: number;
  } {
    const subtotal = cartService.getTotal(cart);
    const discount = 0; // Can be extended with coupon logic
    const shipping = 0; // Free shipping for now, can be calculated based on address
    const tax = subtotal * 0.18; // 18% GST
    const total = subtotal - discount + shipping + tax;

    return {
      subtotal,
      discount,
      shipping,
      tax,
      total,
    };
  }

  /**
   * Generate unique order number
   */
  generateOrderNumber(): string {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return `ORD-${timestamp}-${random}`;
  }

  /**
   * Place order and send emails
   */
  async placeOrder(
    formData: OrderFormData,
    cart: CartItem[],
    orgEmail?: string
  ): Promise<OrderResult> {
    // Validate cart
    if (cart.length === 0) {
      return {
        success: false,
        error: 'Cart is empty',
      };
    }

    // Validate form
    const validation = this.validateOrderForm(formData);
    if (!validation.valid) {
      return {
        success: false,
        error: validation.errors.join(', '),
      };
    }

    // Calculate totals
    const totals = this.calculateOrderTotals(cart);

    // Generate order number
    const orderNumber = this.generateOrderNumber();

    // Prepare order data
    const orderData: OrderData = {
      orderNumber,
      customerName: formData.customerName.trim(),
      customerEmail: formData.customerEmail.trim(),
      customerPhone: formData.customerPhone?.trim(),
      items: cart.map(item => ({
        id: item.id,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        image: item.image,
      })),
      subtotal: totals.subtotal,
      discount: totals.discount > 0 ? totals.discount : undefined,
      shipping: totals.shipping > 0 ? totals.shipping : undefined,
      tax: totals.tax,
      total: totals.total,
      shippingAddress: formData.shippingAddress,
      additionalInfo: formData.additionalInfo?.trim(),
      deliveryInstructions: formData.deliveryInstructions?.trim(),
    };

    // Send emails
    const [confirmationResult, notificationResult] = await Promise.all([
      emailService.sendOrderConfirmationEmail(orderData),
      emailService.sendOrderNotificationEmail(orderData, orgEmail),
    ]);

    // Check if at least one email was sent successfully
    if (!confirmationResult.success && !notificationResult.success) {
      return {
        success: false,
        error: 'Failed to send order emails. Please contact support.',
      };
    }

    // If confirmation email failed but notification succeeded, still return success
    // (order was received by organization)
    if (!confirmationResult.success) {
      console.warn('Order confirmation email failed, but notification was sent');
    }

    return {
      success: true,
      orderNumber,
    };
  }
}

/**
 * Singleton instance of order service
 */
export const orderService = new OrderService();

