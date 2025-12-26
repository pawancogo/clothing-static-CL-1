/**
 * Create Payment Order API
 * Creates a payment order with the payment gateway
 */

import { NextRequest, NextResponse } from 'next/server';
import { getTokenFromRequest, verifyToken } from '@/lib/auth/jwt';
import { prisma } from '@/lib/db/prisma';
import { getPaymentProvider, isPaymentRequired } from '@/lib/payment';
import type { PaymentMethod } from '@/types/payment';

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
    const { orderId, paymentMethod } = body;

    if (!orderId) {
      return NextResponse.json({ error: 'Order ID is required' }, { status: 400 });
    }

    if (!paymentMethod) {
      return NextResponse.json({ error: 'Payment method is required' }, { status: 400 });
    }

    // Verify order ownership
    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        userId: payload.userId,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          },
        },
        payments: {
          where: {
            status: 'PENDING',
          },
          take: 1,
        },
      },
    });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Check if order already has a paid payment
    const paidPayment = await prisma.payment.findFirst({
      where: {
        orderId: order.id,
        status: 'PAID',
      },
    });

    if (paidPayment) {
      return NextResponse.json({ error: 'Order already paid' }, { status: 400 });
    }

    // For Cash on Delivery, no payment gateway integration needed
    if (!isPaymentRequired(paymentMethod as PaymentMethod)) {
      return NextResponse.json({
        success: true,
        requiresGateway: false,
        paymentMethod,
        message: 'Cash on Delivery - Payment will be collected on delivery',
      });
    }

    // Get pending payment or create new one
    let payment = order.payments[0];
    
    if (!payment) {
      payment = await prisma.payment.create({
        data: {
          orderId: order.id,
          amount: order.total.toString(),
          currency: order.currency || 'INR',
          method: paymentMethod as PaymentMethod,
          status: 'PENDING',
        },
      });
    }

    // Create payment order with gateway
    const paymentProvider = getPaymentProvider();
    
    const paymentOrder = await paymentProvider.createOrder({
      orderId: order.id,
      amount: parseFloat(order.total.toString()),
      currency: order.currency || 'INR',
      method: paymentMethod as PaymentMethod,
      customer: {
        id: order.user.id,
        name: order.user.name || 'Customer',
        email: order.user.email,
        phone: order.user.phone || undefined,
      },
      metadata: {
        orderNumber: order.orderNumber,
        paymentId: payment.id,
      },
    });

    // Update payment record with gateway order ID
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        paymentGateway: paymentProvider.getGatewayName(),
        transactionId: paymentOrder.gatewayOrderId,
        metadata: {
          gatewayOrderId: paymentOrder.gatewayOrderId,
          receipt: paymentOrder.receipt,
        },
      },
    });

    return NextResponse.json({
      success: true,
      requiresGateway: true,
      paymentId: payment.id,
      orderId: order.id,
      gatewayOrderId: paymentOrder.gatewayOrderId,
      clientOptions: paymentOrder.clientOptions,
      paymentMethod,
    });
  } catch (error: any) {
    console.error('Create payment order error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create payment order' },
      { status: 500 }
    );
  }
}

