// Custom Logout API Route
// POST /api/auth/logout

import { NextRequest, NextResponse } from 'next/server';
import { COOKIE_NAMES } from '@/lib/auth/cookie-names';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const response = NextResponse.json({
      success: true,
      message: 'Logout successful',
    });

    // Clear all auth token cookies (user, supplier, admin)
    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax' as const,
      maxAge: 0,
      path: '/',
    };

    response.cookies.set(COOKIE_NAMES.USER, '', cookieOptions);
    response.cookies.set(COOKIE_NAMES.SUPPLIER, '', cookieOptions);
    response.cookies.set(COOKIE_NAMES.ADMIN, '', cookieOptions);

    return response;
  } catch (error: any) {
    console.error('Logout error:', error);
    return NextResponse.json(
      { error: error.message || 'Logout failed' },
      { status: 500 }
    );
  }
}
