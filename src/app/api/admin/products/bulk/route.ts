import { NextRequest, NextResponse } from 'next/server';
import { getAuthTokenFromServer } from '@/lib/auth/server';
import { verifyToken } from '@/lib/auth/jwt';
import { userHasAdminRole } from '@/lib/auth/roles';
import { prisma } from '@/lib/db/prisma';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

const bulkActionSchema = z.object({
  action: z.enum(['approve', 'reject', 'archive', 'activate', 'deactivate', 'delete']),
  productIds: z.array(z.string().uuid()),
});

export async function POST(request: NextRequest) {
  try {
    const token = await getAuthTokenFromServer();
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload || !userHasAdminRole(payload.roles)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { action, productIds } = bulkActionSchema.parse(body);

    if (productIds.length === 0) {
      return NextResponse.json(
        { error: 'No products selected' },
        { status: 400 }
      );
    }

    let updateData: any = {};
    let message = '';

    switch (action) {
      case 'approve':
        updateData = { status: 'APPROVED' };
        message = `${productIds.length} product(s) approved`;
        break;
      case 'reject':
        updateData = { status: 'REJECTED' };
        message = `${productIds.length} product(s) rejected`;
        break;
      case 'archive':
        updateData = { status: 'ARCHIVED' };
        message = `${productIds.length} product(s) archived`;
        break;
      case 'activate':
        updateData = { isActive: true };
        message = `${productIds.length} product(s) activated`;
        break;
      case 'deactivate':
        updateData = { isActive: false };
        message = `${productIds.length} product(s) deactivated`;
        break;
      case 'delete':
        // Soft delete
        updateData = { deletedAt: new Date() };
        message = `${productIds.length} product(s) deleted`;
        break;
    }

    const result = await prisma.product.updateMany({
      where: {
        id: { in: productIds },
        deletedAt: null, // Only update non-deleted products
      },
      data: updateData,
    });

    // Create audit logs
    await Promise.all(
      productIds.map((productId) =>
        prisma.auditLog.create({
          data: {
            userId: payload.userId,
            action: `PRODUCT_BULK_${action.toUpperCase()}`,
            resource: 'product',
            resourceId: productId,
            changes: { action, productIds },
          },
        })
      )
    );

    return NextResponse.json({
      success: true,
      message,
      count: result.count,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Bulk action error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to perform bulk action' },
      { status: 500 }
    );
  }
}

