import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db/prisma';
import { requireSupplierSession } from '@/lib/auth/supplier-session';

export const dynamic = 'force-dynamic';

const approveSchema = z.object({
  refundAmount: z.number().nonnegative().optional(),
  notes: z.string().optional(),
});

export async function POST(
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

    if (returnRequest.status !== 'PENDING') {
      return NextResponse.json(
        { error: `Return cannot be approved from status ${returnRequest.status}` },
        { status: 400 }
      );
    }

    const body = await request.json();
    const validated = approveSchema.parse(body);

    const updatedReturn = await prisma.return.update({
      where: { id },
      data: {
        status: 'APPROVED',
        refundAmount: validated.refundAmount ?? returnRequest.refundAmount,
        approvedBy: payload.userId,
        approvedAt: new Date(),
      },
    });

    await prisma.returnStatusLog.create({
      data: {
        returnId: id,
        status: 'APPROVED',
        notes: validated.notes ?? 'Return approved by supplier',
        changedBy: payload.userId,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Return approved successfully',
      data: updatedReturn,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Approve return error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to approve return' },
      { status: 500 }
    );
  }
}

