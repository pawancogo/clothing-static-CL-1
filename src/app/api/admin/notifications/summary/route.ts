import { NextRequest, NextResponse } from 'next/server';
import { getTokenFromRequest, verifyToken } from '@/lib/auth/jwt';
import { userHasAdminRole } from '@/lib/auth/roles';
import { prisma } from '@/lib/db/prisma';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const token = getTokenFromRequest(request);
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload || !userHasAdminRole(payload.roles)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const [
      pendingSuppliers,
      pendingProducts,
      pendingReturns,
      pendingTickets,
      pendingPayouts,
      lowStockProducts,
      unverifiedUsers,
      failedPayments,
    ] = await Promise.all([
      prisma.organization.count({ where: { onboardingStatus: 'PENDING' } }),
      prisma.product.count({ where: { status: 'PENDING_APPROVAL', deletedAt: null } }),
      prisma.return.count({ where: { status: 'PENDING' } }),
      prisma.supportTicket.count({ where: { status: { in: ['OPEN', 'IN_PROGRESS'] } } }),
      prisma.supplierPayout.count({ where: { status: 'PENDING' } }),
      prisma.productVariant.count({
        where: {
          stockQuantity: { lte: 10 },
          isActive: true,
          product: { deletedAt: null, isActive: true },
        },
      }),
      prisma.user.count({
        where: { deletedAt: null, emailVerified: null },
      }),
      prisma.payment.count({
        where: {
          status: 'FAILED',
          createdAt: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          },
        },
      }),
    ]);

    const totalAlerts =
      pendingSuppliers +
      pendingProducts +
      pendingReturns +
      pendingTickets +
      pendingPayouts +
      lowStockProducts +
      unverifiedUsers +
      failedPayments;

    return NextResponse.json({
      success: true,
      data: {
        pendingSuppliers,
        pendingProducts,
        pendingReturns,
        pendingTickets,
        pendingPayouts,
        lowStockProducts,
        unverifiedUsers,
        failedPayments,
        totalAlerts,
      },
    });
  } catch (error: any) {
    console.error('Notification summary error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch notifications' },
      { status: 500 }
    );
  }
}

