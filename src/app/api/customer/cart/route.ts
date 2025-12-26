import { NextRequest, NextResponse } from 'next/server';
import { getTokenFromRequest, verifyToken } from '@/lib/auth/jwt';
import { prisma } from '@/lib/db/prisma';

export async function GET(request: NextRequest) {
  try {
    const token = getTokenFromRequest(request);
    if (!token) {
      return NextResponse.json({ items: [] });
    }

    const payload = verifyToken(token);
    if (!payload?.userId) {
      return NextResponse.json({ items: [] });
    }

    const items = await prisma.cartItem.findMany({
      where: { userId: payload.userId },
      include: {
        product: {
          include: {
            images: { take: 1 },
          },
        },
        variant: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    // Serialize items - convert Decimal to number for client component
    const serializedItems = items.map((item) => ({
      id: item.id,
      quantity: item.quantity,
      product: {
        id: item.product.id,
        name: item.product.name,
        slug: item.product.slug,
        images: item.product.images.map((img) => ({
          url: img.url,
        })),
      },
      variant: {
        id: item.variant.id,
        name: item.variant.name,
        price: Number(item.variant.price), // Convert Decimal to number
        comparePrice: item.variant.comparePrice ? Number(item.variant.comparePrice) : null,
        stockQuantity: item.variant.stockQuantity,
        reservedQuantity: item.variant.reservedQuantity,
        attributes: item.variant.attributes as Record<string, string> | null,
      },
    }));

    return NextResponse.json({ items: serializedItems });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch cart' },
      { status: 500 }
    );
  }
}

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
    const { productId, productSlug, variantId, quantity = 1 } = body;

    if (!productId && !productSlug) {
      return NextResponse.json(
        { error: 'Product identifier required' },
        { status: 400 }
      );
    }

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
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    let variant = null;
    if (variantId) {
      variant = product.variants.find((v) => v.id === variantId) || null;
    }

    if (!variant) {
      variant = product.variants[0] || null;
    }

    if (!variant) {
      return NextResponse.json(
        { error: 'No variants available for this product' },
        { status: 400 }
      );
    }

    if (variant.stockQuantity !== null && quantity > variant.stockQuantity) {
      return NextResponse.json(
        { error: 'Requested quantity exceeds available stock' },
        { status: 400 }
      );
    }

    // Check total cart items limit (e.g., 50 items max)
    const MAX_CART_ITEMS = 50;
    const currentCartCount = await prisma.cartItem.count({
      where: { userId: payload.userId },
    });

    // Check if adding this item would exceed limit
    const existingCartItem = await prisma.cartItem.findUnique({
      where: {
        userId_variantId: {
          userId: payload.userId,
          variantId: variant.id,
        },
      },
    });

    // If item already exists, we're updating quantity, not adding new item
    const isNewItem = !existingCartItem;
    const wouldExceedLimit = isNewItem && currentCartCount >= MAX_CART_ITEMS;

    if (wouldExceedLimit) {
      return NextResponse.json(
        { 
          error: `Cart limit reached. Maximum ${MAX_CART_ITEMS} different items allowed. Please remove some items or update existing ones.`,
          code: 'CART_LIMIT_EXCEEDED',
          maxItems: MAX_CART_ITEMS
        },
        { status: 400 }
      );
    }

    const cartItem = await prisma.cartItem.upsert({
      where: {
        userId_variantId: {
          userId: payload.userId,
          variantId: variant.id,
        },
      },
      update: {
        quantity: {
          increment: quantity,
        },
      },
      create: {
        userId: payload.userId,
        productId: product.id,
        variantId: variant.id,
        quantity,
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

    return NextResponse.json(cartItem, { status: 201 });
  } catch (error: any) {
    console.error('Add to cart error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to add to cart' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const token = getTokenFromRequest(request);
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload?.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Delete all cart items for this user
    const result = await prisma.cartItem.deleteMany({
      where: { userId: payload.userId },
    });

    return NextResponse.json({ 
      success: true, 
      deletedCount: result.count 
    });
  } catch (error: any) {
    console.error('Clear cart error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to clear cart' },
      { status: 500 }
    );
  }
}

