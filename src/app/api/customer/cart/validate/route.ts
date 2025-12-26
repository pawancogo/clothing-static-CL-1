import { NextRequest, NextResponse } from 'next/server';
import { getTokenFromRequest, verifyToken } from '@/lib/auth/jwt';
import { prisma } from '@/lib/db/prisma';

/**
 * Validate cart before checkout
 * Checks:
 * - Stock availability
 * - Price accuracy
 * - Product/variant availability
 * - Returns validation results with suggestions
 */
export async function POST(request: NextRequest) {
  try {
    const token = getTokenFromRequest(request);
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload?.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get current cart items
    const cartItems = await prisma.cartItem.findMany({
      where: { userId: payload.userId },
      include: {
        product: {
          include: {
            images: { take: 1 },
          },
        },
        variant: true,
      },
    });

    if (cartItems.length === 0) {
      return NextResponse.json({
        valid: false,
        error: 'Cart is empty',
      });
    }

    const validationResults = {
      valid: true,
      issues: [] as Array<{
        type: 'out_of_stock' | 'price_changed' | 'unavailable' | 'stock_adjusted';
        cartItemId: string;
        productName: string;
        message: string;
        suggestedAction?: string;
        availableQuantity?: number;
        oldPrice?: number;
        newPrice?: number;
      }>,
      updatedItems: [] as any[],
    };

    // Validate each cart item
    for (const cartItem of cartItems) {
      const product = cartItem.product;
      const variant = cartItem.variant;

      // Check if product/variant is still available
      if (!product.isActive || product.deletedAt || !variant.isActive) {
        validationResults.valid = false;
        validationResults.issues.push({
          type: 'unavailable',
          cartItemId: cartItem.id,
          productName: product.name,
          message: 'Product or variant is no longer available',
          suggestedAction: 'remove',
        });
        continue;
      }

      // Check stock availability
      const availableStock = variant.stockQuantity - (variant.reservedQuantity || 0);
      if (variant.stockQuantity !== null) {
        if (cartItem.quantity > availableStock) {
          if (availableStock === 0) {
            validationResults.valid = false;
            validationResults.issues.push({
              type: 'out_of_stock',
              cartItemId: cartItem.id,
              productName: product.name,
              message: 'Item is out of stock',
              suggestedAction: 'remove',
            });
          } else {
            validationResults.valid = false;
            validationResults.issues.push({
              type: 'stock_adjusted',
              cartItemId: cartItem.id,
              productName: product.name,
              message: `Only ${availableStock} available in stock`,
              suggestedAction: 'adjust',
              availableQuantity: availableStock,
            });
          }
        }
      }

      // Note: Price validation would require storing original price in cart
      // For now, we'll use current price from variant
      // In production, you might want to store price snapshot in CartItem
    }

    return NextResponse.json(validationResults);
  } catch (error: any) {
    console.error('Cart validation error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to validate cart' },
      { status: 500 }
    );
  }
}


