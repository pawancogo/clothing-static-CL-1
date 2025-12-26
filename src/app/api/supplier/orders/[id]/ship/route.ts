import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { requireSupplierSession } from '@/lib/auth/supplier-session';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

const shipOrderSchema = z.object({
  trackingNumber: z.string().min(1, 'Tracking number is required'),
  carrier: z.string().optional(),
  notes: z.string().optional(),
});

// POST - Mark order as shipped with tracking
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const payload = await requireSupplierSession('/supplier/orders');
    const { id } = await params;

    // Verify order belongs to supplier
    const order = await prisma.order.findFirst({
      where: {
        id,
        organizationId: payload.organizationId!,
      },
    });

    if (!order) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      );
    }

    // Check if order can be shipped
    if (order.fulfillmentStatus !== 'PROCESSING') {
      return NextResponse.json(
        { error: `Order must be in PROCESSING status to be shipped. Current status: ${order.fulfillmentStatus}` },
        { status: 400 }
      );
    }

    // Parse and validate request body
    const body = await request.json();
    const validatedData = shipOrderSchema.parse(body);

    // Update order status
    const updatedOrder = await prisma.order.update({
      where: { id },
      data: {
        fulfillmentStatus: 'SHIPPED',
        status: 'SHIPPED',
        shippedAt: new Date(),
      },
    });

    // Create delivery log entry
    await prisma.deliveryLog.create({
      data: {
        orderId: id,
        status: 'SHIPPED',
        trackingNumber: validatedData.trackingNumber,
        location: validatedData.carrier || null,
        notes: validatedData.notes || null,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Order marked as shipped successfully',
      data: updatedOrder,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Ship order error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to mark order as shipped' },
      { status: 500 }
    );
  }
}

