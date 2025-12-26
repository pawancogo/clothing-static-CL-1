import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { requireSupplierSession } from '@/lib/auth/supplier-session';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const payload = await requireSupplierSession('/supplier/notifications');

    const [
      pendingOrders,
      pendingReturns,
      lowStockVariants,
      pendingPayouts,
      openTickets,
    ] = await Promise.all([
      prisma.order.count({
        where: {
          organizationId: payload.organizationId!,
          fulfillmentStatus: 'PENDING',
        },
      }),
      prisma.return.count({
        where: {
          organizationId: payload.organizationId!,
          status: 'PENDING',
        },
      }),
      prisma.productVariant.count({
        where: {
          product: { organizationId: payload.organizationId! },
          stockQuantity: { lte: 10 },
          isActive: true,
        },
      }),
      prisma.supplierPayout.count({
        where: {
          organizationId: payload.organizationId!,
          status: 'PENDING',
        },
      }),
      prisma.supportTicket.count({
        where: {
          organizationId: payload.organizationId!,
          status: { in: ['OPEN', 'IN_PROGRESS', 'WAITING_CUSTOMER'] },
        },
      }),
    ]);

    const totalAlerts =
      pendingOrders +
      pendingReturns +
      lowStockVariants +
      pendingPayouts +
      openTickets;

    return NextResponse.json({
      success: true,
      data: {
        pendingOrders,
        pendingReturns,
        lowStockVariants,
        pendingPayouts,
        openTickets,
        totalAlerts,
      },
    });
  } catch (error: any) {
    console.error('Supplier notification summary error:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to fetch supplier notifications' },
      { status: 500 }
    );
  }
}


