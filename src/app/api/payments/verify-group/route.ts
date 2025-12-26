/**
 * Verify Payment for Order Group API
 * Verifies payment for all orders in an order group
 */

import { NextRequest, NextResponse } from 'next/server';
import { getTokenFromRequest, verifyToken } from '@/lib/auth/jwt';
import { prisma } from '@/lib/db/prisma';
import { getPaymentProvider } from '@/lib/payment';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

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
    const { orderGroupId, razorpay_payment_id, razorpay_order_id, razorpay_signature } = body;

    if (!orderGroupId) {
      return NextResponse.json({ error: 'Order Group ID is required' }, { status: 400 });
    }

    // Get order group with all orders and payments
    const orderGroup = await prisma.orderGroup.findFirst({
      where: {
        id: orderGroupId,
        userId: payload.userId,
      },
      include: {
        orders: {
          include: {
            payments: {
              where: {
                status: 'PENDING',
              },
              orderBy: {
                createdAt: 'desc',
              },
            },
          },
        },
      },
    });

    if (!orderGroup) {
      return NextResponse.json({ error: 'Order group not found' }, { status: 404 });
    }

    // Get the first payment to get transaction ID
    const firstPayment = orderGroup.orders
      .flatMap(o => o.payments)
      .find(p => p.transactionId);

    if (!firstPayment) {
      return NextResponse.json({ error: 'No pending payment found' }, { status: 404 });
    }

    // Verify payment with gateway
    const paymentProvider = getPaymentProvider();
    
    const verification = await paymentProvider.verifyPayment({
      paymentId: razorpay_payment_id || firstPayment.transactionId || '',
      orderId: razorpay_order_id || firstPayment.transactionId || '',
      signature: razorpay_signature,
      metadata: {
        orderGroupId: orderGroup.id,
      },
    });

    // Update all payments in the group
    const allPayments = orderGroup.orders.flatMap(o => o.payments);
    
    await prisma.$transaction(
      allPayments.map(payment =>
        prisma.payment.update({
          where: { id: payment.id },
          data: {
            status: verification.status,
            transactionId: verification.transactionId,
            paidAt: verification.success ? new Date() : null,
            metadata: {
              ...(payment.metadata as any || {}),
              verification: verification.metadata,
              verifiedAt: new Date().toISOString(),
              razorpay_payment_id: razorpay_payment_id,
              razorpay_order_id: razorpay_order_id,
            },
          },
        })
      )
    );

    // Update all orders in the group
    if (verification.success) {
      await prisma.$transaction(
        orderGroup.orders.map(order =>
          prisma.order.update({
            where: { id: order.id },
            data: {
              paymentStatus: 'PAID',
              status: order.status === 'PENDING' ? 'CONFIRMED' : order.status,
            },
          })
        )
      );
    } else {
      await prisma.$transaction(
        orderGroup.orders.map(order =>
          prisma.order.update({
            where: { id: order.id },
            data: {
              paymentStatus: 'FAILED',
            },
          })
        )
      );
    }

    return NextResponse.json({
      success: verification.success,
      orderGroup: {
        id: orderGroup.id,
        groupNumber: orderGroup.groupNumber,
        orderCount: orderGroup.orders.length,
        paymentStatus: verification.success ? 'PAID' : 'FAILED',
      },
      orders: orderGroup.orders.map(order => ({
        id: order.id,
        orderNumber: order.orderNumber,
        paymentStatus: verification.success ? 'PAID' : 'FAILED',
      })),
    });
  } catch (error: any) {
    console.error('Verify payment group error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to verify payment' },
      { status: 500 }
    );
  }
}

