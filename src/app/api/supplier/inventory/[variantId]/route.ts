import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db/prisma';
import { requireSupplierSession } from '@/lib/auth/supplier-session';

export const dynamic = 'force-dynamic';

const updateStockSchema = z.object({
  stockQuantity: z.number().int().nonnegative(),
  reservedQuantity: z.number().int().nonnegative().optional(),
  isActive: z.boolean().optional(),
  notes: z.string().optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ variantId: string }> }
) {
  try {
    const payload = await requireSupplierSession('/supplier/inventory');
    const { variantId } = await params;

    const variant = await prisma.productVariant.findFirst({
      where: {
        id: variantId,
        product: {
          organizationId: payload.organizationId!,
        },
      },
      include: {
        product: true,
      },
    });

    if (!variant) {
      return NextResponse.json({ error: 'Variant not found' }, { status: 404 });
    }

    const body = await request.json();
    const validated = updateStockSchema.parse(body);

    const updatedVariant = await prisma.productVariant.update({
      where: { id: variantId },
      data: {
        stockQuantity: validated.stockQuantity,
        reservedQuantity:
          validated.reservedQuantity !== undefined
            ? validated.reservedQuantity
            : variant.reservedQuantity,
        isActive: validated.isActive ?? variant.isActive,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Stock updated successfully',
      data: updatedVariant,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Inventory update error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update inventory' },
      { status: 500 }
    );
  }
}

