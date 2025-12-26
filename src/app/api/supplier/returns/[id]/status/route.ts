import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db/prisma';
import { requireSupplierSession } from '@/lib/auth/supplier-session';
import { ReturnStatus, RefundStatus } from '@prisma/client';

export const dynamic = 'force-dynamic';

const statusSchema = z.object({
  status: z.nativeEnum(ReturnStatus).optional(),
  refundStatus: z.nativeEnum(RefundStatus).optional(),
  refundAmount: z.number().nonnegative().optional(),
  notes: z.string().optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const payload = await requireSupplierSession('/supplier/returns');
    const { id } = await params;

    const returnRequest = await prisma.return.findFirst({
      where: {
        id,
      organizationId: payload.organizationId!,
      },
    });

    if (!returnRequest) {
      return NextResponse.json({ error: 'Return not found' }, { status: 404 });
    }

    const body = await request.json();
    const validated = statusSchema.parse(body);

    if (!validated.status && !validated.refundStatus && validated.refundAmount === undefined) {
      return NextResponse.json(
        { error: 'No changes provided' },
        { status: 400 }
      );
    }

    const updateData: any = {};

    if (validated.status) {
      updateData.status = validated.status;
      if (validated.status === 'REFUNDED') {
        updateData.completedAt = new Date();
      }
    }

    if (validated.refundStatus) {
      updateData.refundStatus = validated.refundStatus;
    }

    if (validated.refundAmount !== undefined) {
      updateData.refundAmount = validated.refundAmount;
    }

    const updatedReturn = await prisma.return.update({
      where: { id },
      data: updateData,
    });

    if (validated.status) {
      await prisma.returnStatusLog.create({
        data: {
          returnId: id,
          status: validated.status,
          notes: validated.notes,
          changedBy: payload.userId,
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Return updated successfully',
      data: updatedReturn,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Update return status error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update return' },
      { status: 500 }
    );
  }
}

