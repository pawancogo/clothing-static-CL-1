import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { requireSupplierSession } from '@/lib/auth/supplier-session';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

const updateFulfillmentSchema = z.object({
  fulfillmentStatus: z.enum(['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']),
});

// PATCH - Update order fulfillment status
export async function PATCH(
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

    // Parse and validate request body
    const body = await request.json();
    const validatedData = updateFulfillmentSchema.parse(body);

    // Update order fulfillment status
    const updateData: any = {
      fulfillmentStatus: validatedData.fulfillmentStatus,
    };

    // Update timestamps based on status
    if (validatedData.fulfillmentStatus === 'SHIPPED' && !order.shippedAt) {
      updateData.shippedAt = new Date();
    }
    if (validatedData.fulfillmentStatus === 'DELIVERED' && !order.deliveredAt) {
      updateData.deliveredAt = new Date();
    }
    if (validatedData.fulfillmentStatus === 'CANCELLED' && !order.cancelledAt) {
      updateData.cancelledAt = new Date();
    }

    // Update order status to match fulfillment status where appropriate
    if (['SHIPPED', 'DELIVERED'].includes(validatedData.fulfillmentStatus)) {
      updateData.status = validatedData.fulfillmentStatus;
    }

    const updatedOrder = await prisma.order.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({
      success: true,
      message: 'Order fulfillment status updated successfully',
      data: updatedOrder,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Update fulfillment error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update order fulfillment status' },
      { status: 500 }
    );
  }
}

