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
    const type = searchParams.get('type') || 'payouts'; // 'payouts' or 'transactions'
    const showAll = searchParams.get('showAll') === 'true';
    const page = Math.max(parseInt(searchParams.get('page') ?? '1', 10) || 1, 1);
    const pageSize = showAll ? 1000 : 15;
    const skip = showAll ? 0 : (page - 1) * pageSize;
    const searchQuery = searchParams.get('q')?.trim() || '';
    const statusFilter = searchParams.get('status');
    const orgFilter = searchParams.get('org');
    const transactionTypeFilter = searchParams.get('transactionType');

    if (type === 'payouts') {
      const where: any = {};

      if (searchQuery) {
        where.OR = [
          { transactionId: { contains: searchQuery, mode: 'insensitive' } },
          { organization: { name: { contains: searchQuery, mode: 'insensitive' } } },
          { organization: { slug: { contains: searchQuery, mode: 'insensitive' } } },
        ];
      }

      if (statusFilter) {
        where.status = statusFilter;
      }

      if (orgFilter) {
        where.organizationId = orgFilter;
      }

      const [payouts, total] = await Promise.all([
        prisma.supplierPayout.findMany({
          where,
          include: {
            organization: true,
          },
          orderBy: { createdAt: 'desc' },
          take: pageSize,
          skip,
        }),
        prisma.supplierPayout.count({ where }),
      ]);

      const serializedPayouts = payouts.map((payout) => ({
        ...payout,
        createdAt: payout.createdAt.toISOString(),
        updatedAt: payout.updatedAt.toISOString(),
        periodStart: payout.periodStart.toISOString(),
        periodEnd: payout.periodEnd.toISOString(),
        processedAt: payout.processedAt?.toISOString() || null,
        amount: payout.amount.toString(),
        commission: payout.commission.toString(),
      }));

      return NextResponse.json({
        payouts: serializedPayouts,
        total,
        page,
        pageSize,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      });
    } else {
      // Transactions
      const where: any = {};

      if (searchQuery) {
        where.OR = [
          { id: { contains: searchQuery, mode: 'insensitive' } },
          { referenceId: { contains: searchQuery, mode: 'insensitive' } },
          { description: { contains: searchQuery, mode: 'insensitive' } },
        ];
      }

      if (statusFilter) {
        where.status = statusFilter;
      }

      if (transactionTypeFilter) {
        where.type = transactionTypeFilter;
      }

      if (orgFilter) {
        where.organizationId = orgFilter;
      }

      const [transactions, total] = await Promise.all([
        prisma.transaction.findMany({
          where,
          include: {
            payout: {
              include: {
                organization: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: pageSize,
          skip,
        }),
        prisma.transaction.count({ where }),
      ]);

      const serializedTransactions = transactions.map((transaction) => ({
        ...transaction,
        createdAt: transaction.createdAt.toISOString(),
        updatedAt: transaction.updatedAt.toISOString(),
        amount: transaction.amount.toString(),
      }));

      return NextResponse.json({
        transactions: serializedTransactions,
        total,
        page,
        pageSize,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      });
    }
  } catch (error: any) {
    console.error('Get finance data API error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch finance data' },
      { status: 500 }
    );
  }
}

