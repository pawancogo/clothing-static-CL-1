/**
 * Verify Payment API
 * Verifies payment after user completes payment on gateway
 */

import { NextRequest, NextResponse } from 'next/server';
import { getTokenFromRequest, verifyToken } from '@/lib/auth/jwt';
import { prisma } from '@/lib/db/prisma';
import { getPaymentProvider } from '@/lib/payment';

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
    const { paymentId, razorpay_payment_id, razorpay_order_id, razorpay_signature } = body;

    if (!paymentId) {
      return NextResponse.json({ error: 'Payment ID is required' }, { status: 400 });
    }

    // Get payment record
    const payment = await prisma.payment.findFirst({
      where: {
        id: paymentId,
        order: {
          userId: payload.userId,
        },
      },
      include: {
        order: true,
      },
    });

    if (!payment) {
      return NextResponse.json({ error: 'Payment not found' }, { status: 404 });
    }

    // Verify payment with gateway
    const paymentProvider = getPaymentProvider();
    
    const verification = await paymentProvider.verifyPayment({
      paymentId: razorpay_payment_id || payment.transactionId || '',
      orderId: razorpay_order_id || payment.transactionId || '',
      signature: razorpay_signature,
      metadata: {
        paymentId,
        orderId: payment.orderId,
      },
    });

    // Update payment record
    const updatedPayment = await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: verification.status,
        transactionId: verification.transactionId,
        paidAt: verification.success ? new Date() : null,
        metadata: {
          ...(payment.metadata as any || {}),
          verification: verification.metadata,
          verifiedAt: new Date().toISOString(),
        },
      },
    });

    // Update order payment status
    if (verification.success) {
      await prisma.order.update({
        where: { id: payment.orderId },
        data: {
          paymentStatus: 'PAID',
          status: 'CONFIRMED', // Move order to confirmed after payment
        },
      });
    } else {
      await prisma.order.update({
        where: { id: payment.orderId },
        data: {
          paymentStatus: 'FAILED',
        },
      });
    }

    return NextResponse.json({
      success: verification.success,
      payment: {
        id: updatedPayment.id,
        status: updatedPayment.status,
        transactionId: updatedPayment.transactionId,
      },
      order: {
        id: payment.order.id,
        orderNumber: payment.order.orderNumber,
        paymentStatus: verification.success ? 'PAID' : 'FAILED',
      },
    });
  } catch (error: any) {
    console.error('Verify payment error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to verify payment' },
      { status: 500 }
    );
  }
}

