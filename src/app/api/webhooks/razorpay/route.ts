/**
 * Razorpay Webhook Handler
 * Handles webhook events from Razorpay
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { getPaymentProvider } from '@/lib/payment';
import type { PaymentWebhookPayload } from '@/types/payment';

export async function POST(request: NextRequest) {
  try {
    // Get raw body for signature verification
    const body = await request.text();
    const signature = request.headers.get('x-razorpay-signature') || '';

    // Parse JSON payload
    const payload: PaymentWebhookPayload = JSON.parse(body);

    // Verify webhook signature
    const paymentProvider = getPaymentProvider();
    const isValid = paymentProvider.verifyWebhookSignature(body, signature);

    if (!isValid) {
      console.error('Invalid webhook signature');
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    // Process webhook
    const verification = await paymentProvider.processWebhook(payload);

    // Find payment by transaction ID
    const payment = await prisma.payment.findFirst({
      where: {
        transactionId: verification.paymentId,
        paymentGateway: 'razorpay',
      },
      include: {
        order: {
          include: {
            orderGroup: {
              include: {
                orders: {
                  include: {
                    payments: {
                      where: {
                        transactionId: verification.paymentId,
                        paymentGateway: 'razorpay',
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!payment) {
      console.warn(`Payment not found for transaction ID: ${verification.paymentId}`);
      // Still return success to Razorpay to prevent retries
      return NextResponse.json({ received: true });
    }

    // Check if this is part of an order group
    const isGroupPayment = payment.order.orderGroup && 
      (payment.metadata as any)?.isGroupPayment === true;

    if (isGroupPayment && payment.order.orderGroup) {
      // Update all payments in the group
      const groupPayments = payment.order.orderGroup.orders.flatMap(o => o.payments);
      
      await prisma.$transaction(
        groupPayments.map(p =>
          prisma.payment.update({
            where: { id: p.id },
            data: {
              status: verification.status,
              transactionId: verification.transactionId,
              paidAt: verification.success ? new Date() : p.paidAt,
              metadata: {
                ...(p.metadata as any || {}),
                webhook: verification.metadata,
                webhookReceivedAt: new Date().toISOString(),
                event: payload.event,
              },
            },
          })
        )
      );

      // Update all orders in the group
      if (verification.success && verification.status === 'PAID') {
        await prisma.$transaction(
          payment.order.orderGroup.orders.map(order =>
            prisma.order.update({
              where: { id: order.id },
              data: {
                paymentStatus: 'PAID',
                status: order.status === 'PENDING' ? 'CONFIRMED' : order.status,
              },
            })
          )
        );
      } else if (verification.status === 'FAILED') {
        await prisma.$transaction(
          payment.order.orderGroup.orders.map(order =>
            prisma.order.update({
              where: { id: order.id },
              data: {
                paymentStatus: 'FAILED',
              },
            })
          )
        );
      }
    } else {
      // Single order payment
      // Update payment record
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: verification.status,
          transactionId: verification.transactionId,
          paidAt: verification.success ? new Date() : payment.paidAt,
          metadata: {
            ...(payment.metadata as any || {}),
            webhook: verification.metadata,
            webhookReceivedAt: new Date().toISOString(),
            event: payload.event,
          },
        },
      });

      // Update order status
      if (verification.success && verification.status === 'PAID') {
        await prisma.order.update({
          where: { id: payment.orderId },
          data: {
            paymentStatus: 'PAID',
            status: payment.order.status === 'PENDING' ? 'CONFIRMED' : payment.order.status,
          },
        });
      } else if (verification.status === 'FAILED') {
        await prisma.order.update({
          where: { id: payment.orderId },
          data: {
            paymentStatus: 'FAILED',
          },
        });
      }
    }

    return NextResponse.json({ received: true });
  } catch (error: any) {
    console.error('Webhook processing error:', error);
    // Return 200 to prevent Razorpay from retrying
    // Log error for manual investigation
    return NextResponse.json({ received: true, error: error.message });
  }
}

// Disable body parsing for webhook to get raw body
export const runtime = 'nodejs';

