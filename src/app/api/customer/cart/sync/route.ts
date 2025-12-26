import { NextRequest, NextResponse } from 'next/server';
import { getTokenFromRequest, verifyToken } from '@/lib/auth/jwt';
import { prisma } from '@/lib/db/prisma';

/**
 * Smart Cart Sync - Merges localStorage cart with server cart intelligently
 * 
 * Strategy:
 * 1. Get existing server cart items
 * 2. Merge localStorage items with server cart (add quantities for same variants)
 * 3. Validate stock and prices
 * 4. Handle out-of-stock and price changes gracefully
 * 5. Return detailed sync results with warnings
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

    const body = await request.json();
    const { items, mergeStrategy = 'merge' } = body; // merge | replace

    if (!Array.isArray(items)) {
      return NextResponse.json(
        { error: 'Invalid request: items must be an array' },
        { status: 400 }
      );
    }

    // Get existing server cart to merge intelligently
    const existingCartItems = await prisma.cartItem.findMany({
      where: { userId: payload.userId },
      include: {
        variant: {
          include: {
            product: true,
          },
        },
      },
    });

    const syncedItems = [];
    const warnings = [];
    const errors = [];
    const removedItems = [];

    // Process each item from localStorage
    for (const item of items) {
      try {
        const { productId, productSlug, quantity = 1, price: localPrice } = item;

        if (!productId && !productSlug) {
          errors.push({ 
            item, 
            error: 'Product identifier required',
            productName: item.name || 'Unknown product'
          });
          continue;
        }

        // Find product with current data
        let product = null;
        if (productId) {
          product = await prisma.product.findUnique({
            where: { id: productId },
            include: {
              variants: {
                where: { isActive: true },
                orderBy: { createdAt: 'asc' },
              },
            },
          });
        } else if (productSlug) {
          product = await prisma.product.findFirst({
            where: { slug: productSlug },
            include: {
              variants: {
                where: { isActive: true },
                orderBy: { createdAt: 'asc' },
              },
            },
          });
        }

        if (!product) {
          errors.push({ 
            item, 
            error: 'Product no longer available',
            productName: item.name || 'Unknown product'
          });
          continue;
        }

        // Check if product is still active
        if (!product.isActive || product.deletedAt) {
          errors.push({ 
            item, 
            error: 'Product has been removed',
            productName: product.name
          });
          continue;
        }

        // Get first available variant
        const variant = product.variants[0];
        if (!variant) {
          errors.push({ 
            item, 
            error: 'Product variant no longer available',
            productName: product.name
          });
          continue;
        }

        // Check if variant is active
        if (!variant.isActive) {
          errors.push({ 
            item, 
            error: 'Product variant is no longer available',
            productName: product.name
          });
          continue;
        }

        // Check stock availability
        const availableStock = variant.stockQuantity - (variant.reservedQuantity || 0);
        if (variant.stockQuantity !== null && quantity > availableStock) {
          if (availableStock > 0) {
            // Partial stock available - adjust quantity
            warnings.push({
              item,
              warning: `Only ${availableStock} available in stock. Quantity adjusted.`,
              productName: product.name,
              requestedQuantity: quantity,
              adjustedQuantity: availableStock
            });
          } else {
            errors.push({ 
              item, 
              error: 'Out of stock',
              productName: product.name
            });
            continue;
          }
        }

        // Check for price changes
        const currentPrice = parseFloat(variant.price.toString());
        if (localPrice && Math.abs(currentPrice - localPrice) > 0.01) {
          warnings.push({
            item,
            warning: `Price has changed from ₹${localPrice.toFixed(2)} to ₹${currentPrice.toFixed(2)}`,
            productName: product.name,
            oldPrice: localPrice,
            newPrice: currentPrice
          });
        }

        // Find existing cart item for this variant
        const existingItem = existingCartItems.find(
          ci => ci.variantId === variant.id
        );

        let finalQuantity = quantity;
        if (existingItem && mergeStrategy === 'merge') {
          // Merge: add localStorage quantity to existing quantity
          finalQuantity = existingItem.quantity + quantity;
          
          // Check if merged quantity exceeds stock
          if (variant.stockQuantity !== null && finalQuantity > availableStock) {
            finalQuantity = Math.max(existingItem.quantity, availableStock);
            if (finalQuantity > existingItem.quantity) {
              warnings.push({
                item,
                warning: `Merged quantity adjusted due to stock limits`,
                productName: product.name,
                finalQuantity
              });
            }
          }
        }

        // Upsert cart item
        const cartItem = await prisma.cartItem.upsert({
          where: {
            userId_variantId: {
              userId: payload.userId,
              variantId: variant.id,
            },
          },
          update: {
            quantity: mergeStrategy === 'merge' && existingItem
              ? finalQuantity
              : quantity,
          },
          create: {
            userId: payload.userId,
            productId: product.id,
            variantId: variant.id,
            quantity: finalQuantity,
          },
          include: {
            product: {
              include: {
                images: { take: 1 },
              },
            },
            variant: true,
          },
        });

        syncedItems.push(cartItem);
      } catch (error: any) {
        errors.push({ 
          item, 
          error: error.message || 'Failed to sync item',
          productName: item.name || 'Unknown product'
        });
      }
    }

    // Validate and clean up existing server cart items (remove out-of-stock, inactive)
    for (const existingItem of existingCartItems) {
      const variant = existingItem.variant;
      const product = variant.product;
      
      // Check if product/variant is still available
      if (!product.isActive || product.deletedAt || !variant.isActive) {
        await prisma.cartItem.delete({
          where: { id: existingItem.id }
        });
        removedItems.push({
          productName: product.name,
          reason: 'Product or variant no longer available'
        });
        continue;
      }

      // Check stock
      const availableStock = variant.stockQuantity - (variant.reservedQuantity || 0);
      if (variant.stockQuantity !== null && existingItem.quantity > availableStock) {
        if (availableStock > 0) {
          // Adjust quantity
          await prisma.cartItem.update({
            where: { id: existingItem.id },
            data: { quantity: availableStock }
          });
          warnings.push({
            warning: `Quantity adjusted for ${product.name} due to stock limits`,
            productName: product.name,
            adjustedQuantity: availableStock
          });
        } else {
          // Remove out of stock
          await prisma.cartItem.delete({
            where: { id: existingItem.id }
          });
          removedItems.push({
            productName: product.name,
            reason: 'Out of stock'
          });
        }
      }
    }

    return NextResponse.json({
      success: true,
      synced: syncedItems.length,
      failed: errors.length,
      removed: removedItems.length,
      items: syncedItems,
      warnings: warnings.length > 0 ? warnings : undefined,
      errors: errors.length > 0 ? errors : undefined,
      removedItems: removedItems.length > 0 ? removedItems : undefined,
    });
  } catch (error: any) {
    console.error('Sync cart error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to sync cart' },
      { status: 500 }
    );
  }
}

