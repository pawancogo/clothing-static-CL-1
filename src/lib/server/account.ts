import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { PASSWORD_REQUIREMENTS } from '@/constants/auth.constants';
import { getTokenFromRequest, verifyToken } from '@/lib/auth/jwt';
import { prisma } from '@/lib/db/prisma';

/**
 * Shared handler for updating the authenticated user's profile details.
 */
export async function handleProfileUpdate(request: NextRequest) {
  try {
    const token = getTokenFromRequest(request);
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload?.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const nameProvided = Object.prototype.hasOwnProperty.call(body, 'name');
    const phoneProvided = Object.prototype.hasOwnProperty.call(body, 'phone');

    if (!nameProvided && !phoneProvided) {
      return NextResponse.json(
        { error: 'Nothing to update. Provide name or phone.' },
        { status: 400 }
      );
    }

    const name =
      nameProvided && typeof body.name === 'string'
        ? body.name.trim() || null
        : undefined;
    const phone =
      phoneProvided && typeof body.phone === 'string'
        ? body.phone.trim() || null
        : undefined;

    const data: { name?: string | null; phone?: string | null } = {};
    if (nameProvided) {
      data.name = (name ?? null) as string | null;
    }
    if (phoneProvided) {
      data.phone = (phone ?? null) as string | null;
    }

    const updatedUser = await prisma.user.update({
      where: { id: payload.userId },
      data,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
      },
    });

    return NextResponse.json({ user: updatedUser });
  } catch (error) {
    console.error('Profile update error:', error);
    return NextResponse.json(
      { error: 'Failed to update profile' },
      { status: 500 }
    );
  }
}

/**
 * Shared handler for updating the authenticated user's password.
 */
export async function handlePasswordChange(request: NextRequest) {
  try {
    const token = getTokenFromRequest(request);
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload?.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { error: 'Current and new passwords are required' },
        { status: 400 }
      );
    }

    if (newPassword.length < PASSWORD_REQUIREMENTS.MIN_LENGTH) {
      return NextResponse.json(
        {
          error: `New password must be at least ${PASSWORD_REQUIREMENTS.MIN_LENGTH} characters`,
        },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { passwordHash: true },
    });

    if (!user || !user.passwordHash) {
      return NextResponse.json(
        { error: 'Password cannot be updated for this account' },
        { status: 400 }
      );
    }

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: 'Incorrect current password' }, { status: 400 });
    }

    const isSamePassword = await bcrypt.compare(newPassword, user.passwordHash);
    if (isSamePassword) {
      return NextResponse.json(
        { error: 'Please choose a different password' },
        { status: 400 }
      );
    }

    const hashed = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: payload.userId },
      data: { passwordHash: hashed },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Password update error:', error);
    return NextResponse.json(
      { error: 'Failed to update password' },
      { status: 500 }
    );
  }
}


