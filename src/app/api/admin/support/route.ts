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
    const priorityFilter = searchParams.get('priority');
    const categoryFilter = searchParams.get('category');
    const orgFilter = searchParams.get('org');
    const userFilter = searchParams.get('user');
    const escalatedFilter = searchParams.get('escalated');

    const where: any = {};

    if (searchQuery) {
      where.OR = [
        { ticketNumber: { contains: searchQuery, mode: 'insensitive' } },
        { subject: { contains: searchQuery, mode: 'insensitive' } },
        { user: { email: { contains: searchQuery, mode: 'insensitive' } } },
        { user: { name: { contains: searchQuery, mode: 'insensitive' } } },
      ];
    }

    if (statusFilter) {
      where.status = statusFilter;
    }

    if (priorityFilter) {
      where.priority = priorityFilter;
    }

    if (categoryFilter) {
      where.category = categoryFilter;
    }

    if (orgFilter) {
      where.organizationId = orgFilter;
    }

    if (userFilter) {
      where.userId = userFilter;
    }

    if (escalatedFilter === 'true') {
      where.isEscalated = true;
    } else if (escalatedFilter === 'false') {
      where.isEscalated = false;
    }

    const [tickets, total] = await Promise.all([
      prisma.supportTicket.findMany({
        where,
        include: {
          user: true,
          organization: true,
          _count: {
            select: {
              messages: true,
              attachments: true,
            },
          },
        },
        orderBy: { updatedAt: 'desc' },
        take: pageSize,
        skip,
      }),
      prisma.supportTicket.count({ where }),
    ]);

    // Convert dates to ISO strings
    const serializedTickets = tickets.map((ticket) => ({
      ...ticket,
      createdAt: ticket.createdAt.toISOString(),
      updatedAt: ticket.updatedAt.toISOString(),
      resolvedAt: ticket.resolvedAt?.toISOString() || null,
    }));

    return NextResponse.json({
      tickets: serializedTickets,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  } catch (error: any) {
    console.error('Get support tickets API error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch support tickets' },
      { status: 500 }
    );
  }
}

