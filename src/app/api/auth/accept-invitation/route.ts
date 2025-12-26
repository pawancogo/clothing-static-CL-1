// Accept Admin Invitation API
// POST /api/auth/accept-invitation
// Accepts an admin invitation by setting password and verifying email

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { verifyToken } from '@/lib/email/verification';
import { VerificationType } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { z } from 'zod';
import { generateToken } from '@/lib/auth/jwt';
import { getAuthCookieName, getAuthCookieOptions, getClearCookieOptions, COOKIE_NAMES } from '@/lib/auth/cookie-names';

export const dynamic = 'force-dynamic';

const acceptInvitationSchema = z.object({
  token: z.string().min(1, 'Token is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  name: z.string().min(2, 'Name is required').optional(),
});

function clearAuthCookies(response: NextResponse) {
  const clearOptions = getClearCookieOptions();
  response.cookies.set(COOKIE_NAMES.ADMIN, '', clearOptions);
  response.cookies.set(COOKIE_NAMES.SUPPLIER, '', clearOptions);
  response.cookies.set(COOKIE_NAMES.USER, '', clearOptions);
  return response;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = acceptInvitationSchema.parse(body);

    // Verify the invitation token
    const tokenResult = await verifyToken(
      validatedData.token,
      VerificationType.ADMIN_INVITATION
    );

    if (!tokenResult.valid || !tokenResult.userId) {
      const errorMessage =
        tokenResult.error === 'Token has expired'
          ? 'This invitation link has expired. Please ask your administrator to resend your invite.'
          : tokenResult.error || 'Invalid or expired invitation token';
      return clearAuthCookies(
        NextResponse.json(
        { error: errorMessage },
        { status: 400 }
      ));
    }

    const userId = tokenResult.userId;

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        organizationUsers: {
          include: {
            role: true,
            organization: true,
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Check if user already has a password (already accepted)
    if (user.passwordHash) {
      return NextResponse.json(
        { error: 'Invitation has already been accepted' },
        { status: 400 }
      );
    }

    // Hash password
    const passwordHash = await bcrypt.hash(validatedData.password, 10);

    // Update user with password and verify email
    await prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash,
        emailVerified: new Date(),
        ...(validatedData.name && { name: validatedData.name }),
      },
    });

    // Get user roles for token generation
    const roles = user.organizationUsers.map((ou) => ou.role.slug);
    const token = await generateToken(userId);
    const cookieName = getAuthCookieName(roles);

    // Create response
    const response = clearAuthCookies(NextResponse.json({
      success: true,
      message: 'Invitation accepted successfully',
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
        },
      },
    }));

    // Set auth cookie
    const cookieOptions = getAuthCookieOptions();
    response.cookies.set(cookieName, token, cookieOptions);

    return response;
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return clearAuthCookies(
        NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      ));
    }

    console.error('Accept invitation error:', error);
    return clearAuthCookies(
      NextResponse.json(
      { error: error.message || 'Failed to accept invitation' },
      { status: 500 }
    ));
  }
}

// GET endpoint to verify token and show form
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');
    const type = searchParams.get('type');

    if (!token) {
      return clearAuthCookies(
        NextResponse.json(
        { error: 'Token is required' },
        { status: 400 }
      ));
    }

    if (type !== 'admin') {
      return clearAuthCookies(
        NextResponse.json(
        { error: 'Invalid invitation type' },
        { status: 400 }
      ));
    }

    // Verify the invitation token
    const tokenResult = await verifyToken(
      token,
      VerificationType.ADMIN_INVITATION,
      { consume: false }
    );

    if (!tokenResult.valid || !tokenResult.userId) {
      const errorMessage =
        tokenResult.error === 'Token has expired'
          ? 'This invitation link has expired. Please ask your administrator to resend your invite.'
          : tokenResult.error || 'Invalid or expired invitation token';
      return clearAuthCookies(
        NextResponse.json(
        { error: errorMessage },
        { status: 400 }
      ));
    }

    // Get user info
    const user = await prisma.user.findUnique({
      where: { id: tokenResult.userId },
      select: {
        id: true,
        email: true,
        name: true,
        passwordHash: true,
      },
    });

    if (!user) {
      return clearAuthCookies(
        NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      ));
    }

    // Check if already accepted
    if (user.passwordHash) {
      return clearAuthCookies(
        NextResponse.json(
        { error: 'Invitation has already been accepted' },
        { status: 400 }
      ));
    }

    return clearAuthCookies(NextResponse.json({
      valid: true,
      user: {
        email: user.email,
        name: user.name,
      },
    }));
  } catch (error: any) {
    console.error('Verify invitation token error:', error);
    return clearAuthCookies(
      NextResponse.json(
      { error: error.message || 'Failed to verify invitation token' },
      { status: 500 }
    ));
  }
}

