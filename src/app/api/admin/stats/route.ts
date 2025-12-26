// Admin Stats API
// GET /api/admin/stats - Get detailed database statistics

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const [
      userCount,
      orgCount,
      roleCount,
      categoryCount,
      productCount,
      orderCount,
      pendingSuppliers,
      verifiedUsers,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.organization.count(),
      prisma.role.count(),
      prisma.category.count(),
      prisma.product.count().catch(() => 0),
      prisma.order.count().catch(() => 0),
      prisma.organization.count({
        where: { onboardingStatus: 'PENDING' },
      }),
      prisma.user.count({
        where: { emailVerified: { not: null } },
      }),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        users: {
          total: userCount,
          verified: verifiedUsers,
          unverified: userCount - verifiedUsers,
        },
        organizations: {
          total: orgCount,
          pending: pendingSuppliers,
          active: orgCount - pendingSuppliers,
        },
        roles: roleCount,
        categories: categoryCount,
        products: productCount,
        orders: orderCount,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 }
    );
  }
}

