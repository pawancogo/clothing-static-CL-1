// Email Verification API
// POST /api/auth/verify-email

import { NextRequest, NextResponse } from 'next/server';
import { verifyEmailSchema } from '@/lib/validations/auth';
import { verifyToken, verifyTokenByCode } from '@/lib/email/verification';
import { generateToken } from '@/lib/auth/jwt';
import { prisma } from '@/lib/db/prisma';
import { VerificationType } from '@prisma/client';
import { getUserRoles, getOrganizationId } from '@/lib/auth/permissions';
import { getAuthCookieName } from '@/lib/auth/cookie-names';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { token, code, loginOnVerify } = verifyEmailSchema.parse(body);

    let verification;
    if (code) {
      verification = await verifyTokenByCode(code, VerificationType.EMAIL_VERIFICATION);
    } else if (token) {
      verification = await verifyToken(token, VerificationType.EMAIL_VERIFICATION);
    } else {
      return NextResponse.json(
        { error: 'Verification code or token is required' },
        { status: 400 }
      );
    }

    if (!verification.valid || !verification.userId) {
      // If already verified, treat as success
      if (verification.alreadyVerified && verification.userId) {
        const user = await prisma.user.findUnique({
          where: { id: verification.userId },
        });
        if (user?.emailVerified) {
          // User is already verified, generate token and return success
          const shouldLogin = loginOnVerify || !!token || !!code;
          const responseBody: any = {
            success: true,
            message: 'Email already verified',
            authenticated: shouldLogin,
          };
          const response = NextResponse.json(responseBody);
          
          if (shouldLogin) {
            const jwt = await generateToken(user.id);
            const organizationId = await getOrganizationId(user.id);
            const roles = await getUserRoles(user.id, organizationId);
            const cookieName = getAuthCookieName(roles);
            
            // Clear all other auth cookies to ensure only one session
            const cookieOptions = {
              httpOnly: true,
              secure: process.env.NODE_ENV === 'production',
              sameSite: 'lax' as const,
              maxAge: 0,
              path: '/',
            };
            response.cookies.set('auth-token-user', '', cookieOptions);
            response.cookies.set('auth-token-supplier', '', cookieOptions);
            response.cookies.set('auth-token-admin', '', cookieOptions);
            
            response.cookies.set(cookieName, jwt, {
              httpOnly: true,
              secure: process.env.NODE_ENV === 'production',
              sameSite: 'lax',
              maxAge: 30 * 24 * 60 * 60,
              path: '/',
            });
          }
          return response;
        }
      }
      
      return NextResponse.json(
        { error: verification.error || 'Invalid or expired verification token' },
        { status: 400 }
      );
    }

    // Update user email verification status (only if not already verified)
    const user = await prisma.user.findUnique({
      where: { id: verification.userId },
    });

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Only update if not already verified
    if (!user.emailVerified) {
      await prisma.user.update({
        where: { id: verification.userId },
        data: {
          emailVerified: new Date(),
        },
      });
    }

    // Auto-login when verifying via token (email link) or when loginOnVerify is true
    const shouldLogin = loginOnVerify || !!token;

    // Get updated user data after verification
    const updatedUser = await prisma.user.findUnique({
      where: { id: verification.userId },
    });

    if (!updatedUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    const responseBody: any = {
      success: true,
      message: 'Email verified successfully',
      authenticated: shouldLogin,
    };

    const response = NextResponse.json(responseBody);

    if (shouldLogin) {
      const jwt = await generateToken(updatedUser.id);
      // Get user roles to determine cookie name
      const organizationId = await getOrganizationId(updatedUser.id);
      const roles = await getUserRoles(updatedUser.id, organizationId);
      const cookieName = getAuthCookieName(roles);
      
      // Clear all other auth cookies to ensure only one session
      const cookieOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax' as const,
        maxAge: 0,
        path: '/',
      };
      response.cookies.set('auth-token-user', '', cookieOptions);
      response.cookies.set('auth-token-supplier', '', cookieOptions);
      response.cookies.set('auth-token-admin', '', cookieOptions);
      
      response.cookies.set(cookieName, jwt, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 30 * 24 * 60 * 60,
        path: '/',
      });
    }

    return response;
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Email verification error:', error);
    return NextResponse.json(
      { error: error.message || 'Email verification failed' },
      { status: 500 }
    );
  }
}

// GET endpoint for email verification links
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const token = searchParams.get('token');

    if (!token) {
      return NextResponse.json(
        { error: 'Verification token is required' },
        { status: 400 }
      );
    }

    // Verify token
    const verification = await verifyToken(token, VerificationType.EMAIL_VERIFICATION);

    if (!verification.valid || !verification.userId) {
      return NextResponse.json(
        { error: verification.error || 'Invalid or expired verification token' },
        { status: 400 }
      );
    }

    // Update user email verification status
    await prisma.user.update({
      where: { id: verification.userId },
      data: {
        emailVerified: new Date(),
      },
    });

    // Redirect to success page or return success response
    return NextResponse.json({
      success: true,
      message: 'Email verified successfully',
    });
  } catch (error: any) {
    console.error('Email verification error:', error);
    return NextResponse.json(
      { error: error.message || 'Email verification failed' },
      { status: 500 }
    );
  }
}

