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
    const { orderId, items, reason, description } = body;

    if (!orderId || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: 'Order and at least one item are required' },
        { status: 400 }
      );
    }

    const order = await prisma.order.findFirst({
      where: { id: orderId, userId: payload.userId },
      include: {
        items: true,
      },
    });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    const orderItemsMap = new Map(order.items.map((item) => [item.id, item]));
    const returnItems = [];

    for (const item of items) {
      const orderItem = orderItemsMap.get(item.orderItemId);
      if (!orderItem) {
        return NextResponse.json(
          { error: 'Invalid order item selected' },
          { status: 400 }
        );
      }
      const quantity = Math.min(orderItem.quantity, Number(item.quantity) || 1);
      returnItems.push({
        orderItemId: orderItem.id,
        productId: orderItem.productId,
        variantId: orderItem.variantId,
        quantity,
      });
    }

    const returnNumber = `RET-${Date.now()}-${Math.random().toString(36).substr(2, 5).toUpperCase()}`;

    const newReturn = await prisma.return.create({
      data: {
        returnNumber,
        orderId: order.id,
        userId: payload.userId,
        organizationId: order.organizationId,
        reason: reason || 'Other',
        status: 'PENDING',
        refundStatus: 'PENDING',
        rejectedReason: description || null,
        items: {
          create: returnItems,
        },
        statusLogs: {
          create: {
            status: 'PENDING',
            notes: 'Return request submitted by customer',
          },
        },
      },
    });

    return NextResponse.json(newReturn, { status: 201 });
  } catch (error: any) {
    console.error('Return creation error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create return' },
      { status: 500 }
    );
  }
}

