import { NextRequest, NextResponse } from 'next/server';
import { getAuthTokenFromServer } from '@/lib/auth/server';
import { verifyToken } from '@/lib/auth/jwt';
import { userHasAdminRole } from '@/lib/auth/roles';
import { prisma } from '@/lib/db/prisma';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

const statusUpdateSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED', 'PENDING_APPROVAL', 'DRAFT', 'ARCHIVED']),
  reason: z.string().optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = await getAuthTokenFromServer();
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload || !userHasAdminRole(payload.roles)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    const { status, reason } = statusUpdateSchema.parse(body);

    // Check if product exists
    const product = await prisma.product.findUnique({
      where: {
        id,
        deletedAt: null,
      },
    });

    if (!product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      );
    }

    // Ensure admin actor exists before logging (may be service tokens)
    const actor = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true },
    });

    // Update product status
    const updatedProduct = await prisma.product.update({
      where: { id },
      data: {
        status,
        updatedAt: new Date(),
      },
    });

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: actor ? payload.userId : null,
        action: `PRODUCT_STATUS_${status}`,
        resource: 'product',
        resourceId: id,
        changes: {
          oldStatus: product.status,
          newStatus: status,
          reason: reason || null,
          actorFallback: actor ? undefined : { userId: payload.userId },
        },
      },
    });

    return NextResponse.json({
      success: true,
      message: `Product ${status.toLowerCase().replace(/_/g, ' ')} successfully`,
      data: updatedProduct,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Update product status error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update product status' },
      { status: 500 }
    );
  }
}

