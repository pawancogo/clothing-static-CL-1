import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { getTokenFromRequest, verifyToken } from '@/lib/auth/jwt';
import { isAdmin } from '@/lib/auth/permissions';
import { ADMIN_ROLE_SLUGS, userHasAdminRole } from '@/lib/auth/roles';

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
    const userStatusFilter = searchParams.get('stage');
    const verifiedFilter = searchParams.get('verified');

    // Get platform organization and admin/supplier roles to exclude
    const [adminRoles, supplierRoles] = await Promise.all([
      prisma.role.findMany({
        where: {
          slug: { in: [...ADMIN_ROLE_SLUGS] },
        },
      }),
      prisma.role.findMany({
        where: {
          slug: { in: ['supplier-owner', 'catalog-manager', 'order-manager', 'support-manager', 'finance-manager'] },
        },
      }),
    ]);

    // Build where clause - exclude admins and suppliers (only show customers)
    const where: any = {
      organizationUsers: {
        none: {
          OR: [
            // Exclude admins
            ...(adminRoles.length > 0
              ? [{ roleId: { in: adminRoles.map((role) => role.id) } }]
              : []),
            // Exclude suppliers
            ...(supplierRoles.length > 0
              ? [{ roleId: { in: supplierRoles.map((r) => r.id) } }]
              : []),
          ],
        },
      },
    };

    // Filter by user status (active/blocked)
    if (userStatusFilter === 'active') {
      where.deletedAt = null;
    } else if (userStatusFilter === 'blocked') {
      where.deletedAt = { not: null };
    }

    if (searchQuery) {
      where.OR = [
        { name: { contains: searchQuery, mode: 'insensitive' } },
        { email: { contains: searchQuery, mode: 'insensitive' } },
      ];
    }

    if (statusFilter === 'verified') {
      where.emailVerified = { not: null };
    } else if (statusFilter === 'pending') {
      where.emailVerified = null;
    }

    // Filter by verified status (alternative to status filter)
    if (verifiedFilter === 'true') {
      where.emailVerified = { not: null };
    } else if (verifiedFilter === 'false') {
      where.emailVerified = null;
    }

    // Get customers with pagination
    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        include: {
          organizationUsers: {
            include: {
              organization: true,
              role: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: pageSize,
        skip,
      }),
      prisma.user.count({ where }),
    ]);

    // Convert dates to ISO strings for JSON serialization
    const serializedUsers = users.map((user) => ({
      ...user,
      emailVerified: user.emailVerified?.toISOString() || null,
      deletedAt: user.deletedAt?.toISOString() || null,
      createdAt: user.createdAt.toISOString(),
    }));

    return NextResponse.json({
      users: serializedUsers,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  } catch (error: any) {
    console.error('Get users API error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch users' },
      { status: 500 }
    );
  }
}

// POST handler for creating users (existing code)
export async function POST(request: NextRequest) {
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

    const body = await request.json();
    const { email, name, phone, password, emailVerified } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: 'User with this email already exists' },
        { status: 400 }
      );
    }

    // Hash password
    const bcrypt = await import('bcryptjs');
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = await prisma.user.create({
      data: {
        email,
        name: name || null,
        phone: phone || null,
        passwordHash: hashedPassword,
        emailVerified: emailVerified ? new Date() : null,
      },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        emailVerified: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      success: true,
      user,
      message: 'User created successfully',
    });
  } catch (error: any) {
    console.error('Create user API error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create user' },
      { status: 500 }
    );
  }
}
