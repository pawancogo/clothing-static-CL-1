import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { getTokenFromRequest, verifyToken } from '@/lib/auth/jwt';
import { isAdmin } from '@/lib/auth/permissions';
import { userHasAdminRole } from '@/lib/auth/roles';

export async function GET(request: NextRequest) {
  try {
    const token = getTokenFromRequest(request);
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const requesterIsAdmin =
      userHasAdminRole(payload.roles) || (await isAdmin(payload.userId));

    if (!requesterIsAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const showAll = searchParams.get('showAll') === 'true';
    const page = Math.max(parseInt(searchParams.get('page') ?? '1', 10) || 1, 1);
    const pageSize = showAll ? 1000 : 15;
    const skip = showAll ? 0 : (page - 1) * pageSize;
    const searchQuery = searchParams.get('q')?.trim() || '';
    const statusFilter = searchParams.get('status');
    const refundStatusFilter = searchParams.get('refundStatus');
    const orgFilter = searchParams.get('org');
    const userFilter = searchParams.get('user');

    const where: any = {};

    if (searchQuery) {
      where.OR = [
        { returnNumber: { contains: searchQuery, mode: 'insensitive' } },
        { order: { orderNumber: { contains: searchQuery, mode: 'insensitive' } } },
        { user: { email: { contains: searchQuery, mode: 'insensitive' } } },
        { user: { name: { contains: searchQuery, mode: 'insensitive' } } },
      ];
    }

    if (statusFilter) {
      where.status = statusFilter;
    }

    if (refundStatusFilter) {
      where.refundStatus = refundStatusFilter;
    }

    if (orgFilter) {
      where.organizationId = orgFilter;
    }

    if (userFilter) {
      where.userId = userFilter;
    }

    const [returns, total] = await Promise.all([
      prisma.return.findMany({
        where,
        include: {
          order: {
            include: {
              user: true,
            },
          },
          organization: true,
          items: {
            include: {
              orderItem: true,
            },
          },
          _count: {
            select: {
              items: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: pageSize,
        skip,
      }),
      prisma.return.count({ where }),
    ]);

    // Convert dates to ISO strings
    const serializedReturns = returns.map((returnItem) => ({
      ...returnItem,
      createdAt: returnItem.createdAt.toISOString(),
      updatedAt: returnItem.updatedAt.toISOString(),
      approvedAt: returnItem.approvedAt?.toISOString() || null,
      completedAt: returnItem.completedAt?.toISOString() || null,
      refundAmount: returnItem.refundAmount?.toString() || null,
    }));

    return NextResponse.json({
      returns: serializedReturns,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  } catch (error: any) {
    console.error('Get returns API error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch returns' },
      { status: 500 }
    );
  }
}

