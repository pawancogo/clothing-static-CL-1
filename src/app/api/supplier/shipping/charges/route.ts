import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db/prisma';
import { requireSupplierSession } from '@/lib/auth/supplier-session';

export const dynamic = 'force-dynamic';

const deliveryChargeSchema = z.object({
  minOrderValue: z.number().nonnegative(),
  maxOrderValue: z.number().positive().optional().nullable(),
  charge: z.number().nonnegative(),
  isActive: z.boolean().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const payload = await requireSupplierSession('/supplier/shipping');

    const body = await request.json();
    const validated = deliveryChargeSchema.parse(body);

    if (
      validated.maxOrderValue !== undefined &&
      validated.maxOrderValue !== null &&
      validated.maxOrderValue <= validated.minOrderValue
    ) {
      return NextResponse.json(
        { error: 'Maximum order value must be greater than minimum order value' },
        { status: 400 }
      );
    }

    const deliveryCharge = await prisma.deliveryCharge.create({
      data: {
        organizationId: payload.organizationId!,
        minOrderValue: validated.minOrderValue,
        maxOrderValue: validated.maxOrderValue ?? null,
        charge: validated.charge,
        isActive: validated.isActive ?? true,
      },
    });

    return NextResponse.json({
      success: true,
      data: deliveryCharge,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Create delivery charge error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create delivery charge' },
      { status: 500 }
    );
  }
}

