import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db/prisma';
import { requireSupplierSession } from '@/lib/auth/supplier-session';

export const dynamic = 'force-dynamic';

const updateSchema = z.object({
  minOrderValue: z.number().nonnegative().optional(),
  maxOrderValue: z.number().positive().optional().nullable(),
  charge: z.number().nonnegative().optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const payload = await requireSupplierSession('/supplier/shipping');
    const { id } = await params;

    const deliveryCharge = await prisma.deliveryCharge.findFirst({
      where: {
        id,
      organizationId: payload.organizationId!,
      },
    });

    if (!deliveryCharge) {
      return NextResponse.json({ error: 'Delivery charge not found' }, { status: 404 });
    }

    const body = await request.json();
    const validated = updateSchema.parse(body);

    if (
      validated.maxOrderValue !== undefined &&
      validated.maxOrderValue !== null &&
      validated.minOrderValue !== undefined &&
      validated.maxOrderValue <= validated.minOrderValue
    ) {
      return NextResponse.json(
        { error: 'Maximum order value must be greater than minimum order value' },
        { status: 400 }
      );
    }

    const updated = await prisma.deliveryCharge.update({
      where: { id },
      data: {
        minOrderValue: validated.minOrderValue ?? deliveryCharge.minOrderValue,
        maxOrderValue:
          validated.maxOrderValue !== undefined
            ? validated.maxOrderValue
            : deliveryCharge.maxOrderValue,
        charge: validated.charge ?? deliveryCharge.charge,
        isActive: validated.isActive ?? deliveryCharge.isActive,
      },
    });

    return NextResponse.json({
      success: true,
      data: updated,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Update delivery charge error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update delivery charge' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const payload = await requireSupplierSession('/supplier/shipping');
    const { id } = await params;

    const deliveryCharge = await prisma.deliveryCharge.findFirst({
      where: {
        id,
      organizationId: payload.organizationId!,
      },
    });

    if (!deliveryCharge) {
      return NextResponse.json({ error: 'Delivery charge not found' }, { status: 404 });
    }

    await prisma.deliveryCharge.delete({ where: { id } });

    return NextResponse.json({
      success: true,
      message: 'Delivery charge deleted',
    });
  } catch (error: any) {
    console.error('Delete delivery charge error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to delete delivery charge' },
      { status: 500 }
    );
  }
}

