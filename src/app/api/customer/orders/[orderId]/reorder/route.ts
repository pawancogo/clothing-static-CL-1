import { NextRequest, NextResponse } from 'next/server';
import { getTokenFromRequest, verifyToken } from '@/lib/auth/jwt';
import { prisma } from '@/lib/db/prisma';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
    const token = getTokenFromRequest(request);
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload?.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { orderId } = await params;

    const order = await prisma.order.findFirst({
      where: { id: orderId, userId: payload.userId },
      include: {
        items: true,
      },
    });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    for (const item of order.items) {
      await prisma.cartItem.upsert({
        where: {
          userId_variantId: {
            userId: payload.userId,
            variantId: item.variantId,
          },
        },
        update: {
          quantity: {
            increment: item.quantity,
          },
        },
        create: {
          userId: payload.userId,
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
        },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Reorder error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to reorder items' },
      { status: 500 }
    );
  }
}

