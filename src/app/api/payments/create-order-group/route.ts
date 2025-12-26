/**
 * Create Payment Order for Order Group API
 * Creates a single payment order for all orders in an order group
 */

import { NextRequest, NextResponse } from 'next/server';
import { getTokenFromRequest, verifyToken } from '@/lib/auth/jwt';
import { prisma } from '@/lib/db/prisma';
import { getPaymentProvider, isPaymentRequired } from '@/lib/payment';
import type { PaymentMethod } from '@/types/payment';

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
    const { orderGroupId, paymentMethod } = body;

    if (!orderGroupId) {
      return NextResponse.json({ error: 'Order Group ID is required' }, { status: 400 });
    }

    if (!paymentMethod) {
      return NextResponse.json({ error: 'Payment method is required' }, { status: 400 });
    }

    // Get order group with all orders
    const orderGroup = await prisma.orderGroup.findFirst({
      where: {
        id: orderGroupId,
        userId: payload.userId,
      },
      include: {
        orders: {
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
        },
      },
    });

    if (!orderGroup) {
      return NextResponse.json({ error: 'Order group not found' }, { status: 404 });
    }

    if (orderGroup.orders.length === 0) {
      return NextResponse.json({ error: 'No orders in group' }, { status: 400 });
    }

    // Check if any order already has a paid payment
    const paidPayments = await prisma.payment.findMany({
      where: {
        orderId: { in: orderGroup.orders.map(o => o.id) },
        status: 'PAID',
      },
    });

    if (paidPayments.length > 0) {
      return NextResponse.json({ error: 'Some orders in group are already paid' }, { status: 400 });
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

    // Calculate total amount for the group
    const totalAmount = parseFloat(orderGroup.totalAmount.toString());

    // Get or create payments for each order
    const payments = [];
    for (const order of orderGroup.orders) {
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
      payments.push(payment);
    }

    // Create a single payment order with gateway for the total group amount
    const paymentProvider = getPaymentProvider();
    const firstOrder = orderGroup.orders[0];
    
    const paymentOrder = await paymentProvider.createOrder({
      orderId: orderGroup.id, // Use group ID as identifier
      amount: totalAmount,
      currency: firstOrder.currency || 'INR',
      method: paymentMethod as PaymentMethod,
      customer: {
        id: firstOrder.user.id,
        name: firstOrder.user.name || 'Customer',
        email: firstOrder.user.email,
        phone: firstOrder.user.phone || undefined,
      },
      metadata: {
        orderGroupId: orderGroup.id,
        groupNumber: orderGroup.groupNumber,
        orderIds: orderGroup.orders.map(o => o.id),
        paymentIds: payments.map(p => p.id),
        orderCount: orderGroup.orders.length,
      },
    });

    // Update all payment records with gateway order ID
    await prisma.$transaction(
      payments.map(payment =>
        prisma.payment.update({
          where: { id: payment.id },
          data: {
            paymentGateway: paymentProvider.getGatewayName(),
            transactionId: paymentOrder.gatewayOrderId,
            metadata: {
              gatewayOrderId: paymentOrder.gatewayOrderId,
              receipt: paymentOrder.receipt,
              orderGroupId: orderGroup.id,
              isGroupPayment: true,
            },
          },
        })
      )
    );

    return NextResponse.json({
      success: true,
      requiresGateway: true,
      paymentIds: payments.map(p => p.id),
      orderGroupId: orderGroup.id,
      gatewayOrderId: paymentOrder.gatewayOrderId,
      clientOptions: paymentOrder.clientOptions,
      paymentMethod,
      orderCount: orderGroup.orders.length,
    });
  } catch (error: any) {
    console.error('Create payment order group error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create payment order' },
      { status: 500 }
    );
  }
}

