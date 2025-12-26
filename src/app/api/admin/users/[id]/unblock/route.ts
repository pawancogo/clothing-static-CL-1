/**
 * Unblock User API Route
 * POST /api/admin/users/[id]/unblock
 * Unblocks a user by removing deletedAt timestamp
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { getAuthTokenFromServer } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Check authentication
    const token = await getAuthTokenFromServer();
    if (!token) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { id } = await params;

    // Get user
    const user = await prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Check if already unblocked
    if (!user.deletedAt) {
      return NextResponse.json(
        { error: 'User is not blocked' },
        { status: 400 }
      );
    }

    // Unblock user (remove soft delete)
    await prisma.user.update({
      where: { id },
      data: {
        deletedAt: null,
      },
    });

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: id,
        action: 'USER_UNBLOCKED',
        resource: 'user',
        resourceId: id,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'User unblocked successfully',
    });
  } catch (error) {
    console.error('Unblock user error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to unblock user' },
      { status: 500 }
    );
  }
}

