import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { getTokenFromRequest, verifyToken } from '@/lib/auth/jwt';
import { isAdmin } from '@/lib/auth/permissions';
import { userHasAdminRole } from '@/lib/auth/roles';
import { OrgStatus, OnboardingStatus, Prisma } from '@prisma/client';

export const dynamic = 'force-dynamic';

function isOrgStatus(value?: string | null): value is OrgStatus {
  const orgStatuses: OrgStatus[] = ['PENDING', 'ACTIVE', 'SUSPENDED', 'REJECTED'];
  return !!value && orgStatuses.includes(value as OrgStatus);
}

function isOnboardingStatus(value?: string | null): value is OnboardingStatus {
  const onboardingStatuses: OnboardingStatus[] = ['PENDING', 'APPROVED', 'REJECTED'];
  return !!value && onboardingStatuses.includes(value as OnboardingStatus);
}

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
    const page = Math.max(parseInt(searchParams.get('page') ?? '1', 10) || 1, 1);
    const pageSize = 15;
    const skip = (page - 1) * pageSize;
    const searchQuery = searchParams.get('q')?.trim() || '';
    const statusFilter = searchParams.get('status');
    const stageFilter = searchParams.get('stage');

    const where: Prisma.OrganizationWhereInput = {
      // Exclude platform organization (only show suppliers)
      slug: { not: 'platform' },
    };

    if (searchQuery) {
      where.OR = [
        { name: { contains: searchQuery, mode: 'insensitive' } },
        { slug: { contains: searchQuery, mode: 'insensitive' } },
        { email: { contains: searchQuery, mode: 'insensitive' } },
        { phone: { contains: searchQuery, mode: 'insensitive' } },
      ];
    }

    if (isOrgStatus(statusFilter)) {
      where.status = statusFilter;
    }

    if (isOnboardingStatus(stageFilter)) {
      where.onboardingStatus = stageFilter;
    }

    const [organizations, total] = await Promise.all([
      prisma.organization.findMany({
        where,
        include: {
          users: {
            include: {
              user: true,
              role: true,
            },
          },
          _count: {
            select: {
              products: true,
              orders: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: pageSize,
        skip,
      }),
      prisma.organization.count({ where }),
    ]);

    // Convert dates to ISO strings and Decimal to number for JSON serialization
    const serializedOrganizations = organizations.map((org) => ({
      ...org,
      createdAt: org.createdAt.toISOString(),
      commissionRate: org.commissionRate ? Number(org.commissionRate) : null,
    }));

    return NextResponse.json({
      organizations: serializedOrganizations,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  } catch (error: any) {
    console.error('Get suppliers API error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch suppliers' },
      { status: 500 }
    );
  }
}

