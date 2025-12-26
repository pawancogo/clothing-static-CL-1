/**
 * Promotion Service - Business logic for promotion/discount code validation and calculation
 */

import type { Promotion } from '@/lib/parser';

export interface PromotionValidationResult {
  valid: boolean;
  promotion?: Promotion;
  error?: string;
}

export interface DiscountCalculation {
  discountAmount: number;
  finalTotal: number;
  promotion: Promotion;
}

export interface IPromotionService {
  validatePromotion(code: string, promotions: Promotion[], cartTotal: number): PromotionValidationResult;
  calculateDiscount(promotion: Promotion, cartTotal: number): DiscountCalculation;
  isPromotionActive(promotion: Promotion): boolean;
}

/**
 * Promotion service implementation
 */
export class PromotionService implements IPromotionService {
  /**
   * Validate promotion code
   */
  validatePromotion(
    code: string,
    promotions: Promotion[],
    cartTotal: number
  ): PromotionValidationResult {
    if (!code || !code.trim()) {
      return { valid: false, error: 'Please enter a promotion code' };
    }

    const normalizedCode = code.trim().toUpperCase();
    const promotion = promotions.find(
      p => p.code.toUpperCase() === normalizedCode
    );

    if (!promotion) {
      return { valid: false, error: 'Invalid promotion code' };
    }

    if (!this.isPromotionActive(promotion)) {
      return { valid: false, error: 'This promotion is not currently active' };
    }

    // Check minimum purchase requirement
    if (promotion.minPurchase && cartTotal < promotion.minPurchase) {
      return {
        valid: false,
        error: `Minimum purchase of ₹${promotion.minPurchase} required for this promotion`,
      };
    }

    return { valid: true, promotion };
  }

  /**
   * Calculate discount amount and final total
   */
  calculateDiscount(promotion: Promotion, cartTotal: number): DiscountCalculation {
    let discountAmount = 0;

    if (promotion.discountType === 'percentage') {
      discountAmount = (cartTotal * promotion.discountValue) / 100;
      
      // Apply maximum discount limit if specified
      if (promotion.maxDiscount && discountAmount > promotion.maxDiscount) {
        discountAmount = promotion.maxDiscount;
      }
    } else if (promotion.discountType === 'fixed') {
      discountAmount = promotion.discountValue;
    }

    // Ensure discount doesn't exceed cart total
    discountAmount = Math.min(discountAmount, cartTotal);

    const finalTotal = Math.max(0, cartTotal - discountAmount);

    return {
      discountAmount,
      finalTotal,
      promotion,
    };
  }

  /**
   * Check if promotion is currently active
   */
  isPromotionActive(promotion: Promotion): boolean {
    if (!promotion.active) {
      return false;
    }

    const now = new Date();

    if (promotion.validFrom) {
      const validFrom = new Date(promotion.validFrom);
      if (now < validFrom) {
        return false;
      }
    }

    if (promotion.validUntil) {
      const validUntil = new Date(promotion.validUntil);
      if (now > validUntil) {
        return false;
      }
    }

    return true;
  }

  /**
   * Get active promotions
   */
  getActivePromotions(promotions: Promotion[]): Promotion[] {
    return promotions.filter(p => this.isPromotionActive(p));
  }
}

/**
 * Singleton instance of promotion service
 */
export const promotionService = new PromotionService();



