import { NextRequest, NextResponse } from 'next/server';
import { getTokenFromRequest, verifyToken } from '@/lib/auth/jwt';
import { prisma } from '@/lib/db/prisma';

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
    const { shippingAddressId, paymentMethod } = body;

    if (!shippingAddressId) {
      return NextResponse.json({ error: 'Shipping address required' }, { status: 400 });
    }

    // Verify address ownership
    const address = await prisma.shippingAddress.findFirst({
      where: { id: shippingAddressId, userId: payload.userId },
    });

    if (!address) {
      return NextResponse.json({ error: 'Invalid shipping address' }, { status: 400 });
    }

    // Get cart items
    const cartItems = await prisma.cartItem.findMany({
      where: { userId: payload.userId },
      include: {
        product: {
          include: {
            organization: true,
            variants: true,
          },
        },
        variant: true,
      },
    });

    if (cartItems.length === 0) {
      return NextResponse.json({ error: 'Cart is empty' }, { status: 400 });
    }

    // Group items by organization
    const itemsByOrg = new Map<string, typeof cartItems>();
    for (const item of cartItems) {
      const orgId = item.product.organizationId;
      if (!itemsByOrg.has(orgId)) {
        itemsByOrg.set(orgId, []);
      }
      itemsByOrg.get(orgId)!.push(item);
    }

    // Create OrderGroup if multiple organizations (Amazon-style grouping)
    let orderGroup = null;
    const hasMultipleSuppliers = itemsByOrg.size > 1;
    
    if (hasMultipleSuppliers) {
      // Calculate total amount for the group
      let groupTotal = 0;
      for (const items of itemsByOrg.values()) {
        const subtotal = items.reduce((sum, item) => {
          return sum + (parseFloat(item.variant.price.toString()) * item.quantity);
        }, 0);
        const shipping = subtotal > 1000 ? 0 : 50;
        const tax = subtotal * 0.18;
        groupTotal += subtotal + shipping + tax;
      }

      const groupNumber = `GRP-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
      
      orderGroup = await prisma.orderGroup.create({
        data: {
          groupNumber,
          userId: payload.userId,
          totalAmount: groupTotal.toString(),
        },
      });
    }

    // Create orders for each organization
    const orders = [];
    for (const [orgId, items] of itemsByOrg.entries()) {
      // Calculate totals
      const subtotal = items.reduce((sum, item) => {
        return sum + (parseFloat(item.variant.price.toString()) * item.quantity);
      }, 0);
      const shipping = subtotal > 1000 ? 0 : 50;
      const tax = subtotal * 0.18;
      const total = subtotal + shipping + tax - 0; // discount would be here

      // Generate order number
      const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

      // Create order
      const order = await prisma.order.create({
        data: {
          orderNumber,
          orderGroupId: orderGroup?.id || null, // Link to group if exists
          userId: payload.userId,
          organizationId: orgId,
          status: 'PENDING',
          paymentStatus: 'PENDING',
          fulfillmentStatus: 'PENDING',
          subtotal: subtotal.toString(),
          tax: tax.toString(),
          shipping: shipping.toString(),
          discount: '0',
          total: total.toString(),
          items: {
            create: items.map((item) => ({
              productId: item.productId,
              variantId: item.variantId,
              quantity: item.quantity,
              price: item.variant.price.toString(),
              comparePrice: item.variant.comparePrice?.toString() || null,
              discount: '0',
              total: (parseFloat(item.variant.price.toString()) * item.quantity).toString(),
            })),
          },
          shippingAddress: {
            connect: { id: shippingAddressId },
          },
          payments: {
            create: {
              amount: total.toString(),
              currency: 'INR',
              method: paymentMethod || 'UPI',
              status: 'PENDING',
            },
          },
        },
        include: {
          items: true,
          organization: true,
          orderGroup: orderGroup ? {
            select: {
              id: true,
              groupNumber: true,
            },
          } : undefined,
        },
      });

      orders.push(order);
    }

    // Clear ALL cart items after all orders are created
    // This ensures all items are removed regardless of organization
    await prisma.cartItem.deleteMany({
      where: {
        userId: payload.userId,
      },
    });

    // Return all orders (or group info if multiple suppliers)
    if (hasMultipleSuppliers && orderGroup) {
      return NextResponse.json({
        success: true,
        orderGroup: {
          id: orderGroup.id,
          groupNumber: orderGroup.groupNumber,
          totalAmount: Number(orderGroup.totalAmount),
          orderCount: orders.length,
        },
        orders: orders.map(order => ({
          id: order.id,
          orderNumber: order.orderNumber,
          organization: order.organization.name,
          total: Number(order.total),
        })),
      });
    } else {
      // Single order - return it directly for backward compatibility
      return NextResponse.json(orders[0]);
    }
  } catch (error: any) {
    console.error('Create order error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create order' },
      { status: 500 }
    );
  }
}

