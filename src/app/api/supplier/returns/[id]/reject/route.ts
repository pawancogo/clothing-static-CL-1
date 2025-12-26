import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db/prisma';
import { requireSupplierSession } from '@/lib/auth/supplier-session';

export const dynamic = 'force-dynamic';

const rejectSchema = z.object({
  reason: z.string().min(5, 'Rejection reason is required'),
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
        { error: `Return cannot be rejected from status ${returnRequest.status}` },
        { status: 400 }
      );
    }

    const body = await request.json();
    const validated = rejectSchema.parse(body);

    const updatedReturn = await prisma.return.update({
      where: { id },
      data: {
        status: 'REJECTED',
        refundStatus: 'FAILED',
        rejectedReason: validated.reason,
        completedAt: new Date(),
      },
    });

    await prisma.returnStatusLog.create({
      data: {
        returnId: id,
        status: 'REJECTED',
        notes: validated.reason,
        changedBy: payload.userId,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Return rejected successfully',
      data: updatedReturn,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Reject return error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to reject return' },
      { status: 500 }
    );
  }
}

