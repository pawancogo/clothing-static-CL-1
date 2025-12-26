// Custom Session API Route
// GET /api/auth/session

import { NextRequest, NextResponse } from 'next/server';
import { getTokenFromRequest, verifyToken } from '@/lib/auth/jwt';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    // Get token from request
    const token = getTokenFromRequest(request);

    if (!token) {
      return NextResponse.json({
        authenticated: false,
        user: null,
      });
    }

    // Verify token
    const payload = verifyToken(token);

    if (!payload) {
      return NextResponse.json({
        authenticated: false,
        user: null,
        error: 'Invalid or expired token',
      });
    }

    return NextResponse.json({
      authenticated: true,
      user: {
        id: payload.userId,
        email: payload.email,
        name: payload.name,
        organizationId: payload.organizationId,
        roles: payload.roles,
        emailVerified: payload.emailVerified,
      },
    });
  } catch (error: any) {
    console.error('Session error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to get session' },
      { status: 500 }
    );
  }
}
