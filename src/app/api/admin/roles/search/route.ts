/**
 * Search Roles API Route
 * GET /api/admin/roles/search
 * Returns roles matching the search query
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { getAuthTokenFromServer } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    // Check authentication
    const token = await getAuthTokenFromServer();
    if (!token) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('q') || '';
    const limit = parseInt(searchParams.get('limit') || '50', 10);

    const where: any = {};
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { slug: { contains: search, mode: 'insensitive' } },
      ];
    }

    const roles = await prisma.role.findMany({
      where,
      select: {
        id: true,
        name: true,
        slug: true,
      },
      orderBy: { name: 'asc' },
      take: limit,
    });

    return NextResponse.json({
      options: roles.map(role => ({
        value: role.id,
        label: role.name,
      })),
    });
  } catch (error) {
    console.error('Search roles error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to search roles' },
      { status: 500 }
    );
  }
}

