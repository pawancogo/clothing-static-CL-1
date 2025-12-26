/**
 * Update User API Route
 * PATCH /api/admin/users/[id]
 * Updates user information
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { getAuthTokenFromServer } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function PATCH(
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
    const body = await request.json().catch(() => ({}));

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

    // Prepare update data
    const updateData: {
      name?: string | null;
      phone?: string | null;
      emailVerified?: Date | null;
    } = {};

    if (body.name !== undefined) {
      updateData.name = body.name && body.name.trim() ? body.name.trim() : null;
    }

    if (body.phone !== undefined) {
      updateData.phone = body.phone && body.phone.trim() ? body.phone.trim() : null;
    }

    if (body.emailVerified !== undefined) {
      updateData.emailVerified = body.emailVerified ? new Date() : null;
    }

    // Update user
    const updatedUser = await prisma.user.update({
      where: { id },
      data: updateData,
    });

    // Create audit log
    const changes: string[] = [];
    if (body.name !== undefined && body.name !== user.name) {
      changes.push(`Name: ${user.name || 'null'} → ${body.name || 'null'}`);
    }
    if (body.phone !== undefined && body.phone !== user.phone) {
      changes.push(`Phone: ${user.phone || 'null'} → ${body.phone || 'null'}`);
    }
    if (body.emailVerified !== undefined) {
      const wasVerified = !!user.emailVerified;
      const nowVerified = !!body.emailVerified;
      if (wasVerified !== nowVerified) {
        changes.push(`Email verification: ${wasVerified ? 'verified' : 'not verified'} → ${nowVerified ? 'verified' : 'not verified'}`);
      }
    }

    if (changes.length > 0) {
      await prisma.auditLog.create({
        data: {
          userId: id,
          action: 'USER_UPDATED',
          resource: 'user',
          resourceId: id,
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: 'User updated successfully',
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        name: updatedUser.name,
        phone: updatedUser.phone,
        emailVerified: updatedUser.emailVerified,
      },
    });
  } catch (error) {
    console.error('Update user error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to update user' },
      { status: 500 }
    );
  }
}

