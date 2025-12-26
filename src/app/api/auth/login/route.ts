/**
 * Login API Route
 * POST /api/auth/login
 * 
 * Handles user authentication and sets appropriate auth cookie
 */

import { NextRequest, NextResponse } from 'next/server';
import { authenticateUser } from '@/actions/auth.action';
import { loginSchema } from '@/schemas/auth.schema';
import { createErrorResponse, createSuccessResponse } from '@/types/api.types';
import { AUTH_COOKIE_NAMES, AUTH_ERROR_MESSAGES } from '@/constants/auth.constants';
import { getClearCookieOptions, getAuthCookieOptions } from '@/lib/auth/cookie-names';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate input
    const validationResult = loginSchema.safeParse(body);
    if (!validationResult.success) {
      return createErrorResponse(
        'Validation failed',
        400,
        validationResult.error.issues
      );
    }

    // Authenticate user
    const result = await authenticateUser(validationResult.data);

    if (!result.success) {
      // Always return generic error message for security (except email verification)
      const errorMessage = result.requiresVerification
        ? result.error || AUTH_ERROR_MESSAGES.EMAIL_NOT_VERIFIED
        : AUTH_ERROR_MESSAGES.INVALID_CREDENTIALS;

      const status = result.requiresVerification ? 403 : 401;

      return createErrorResponse(errorMessage, status);
    }

    // Create response
    const response = result.requiresVerification
      ? createSuccessResponse(
          {
            requiresVerification: true,
            email: result.email,
          },
          'Email verification required to continue'
        )
      : createSuccessResponse(
          {
            user: result.user,
          },
          'Login successful'
        );

    const nextResponse = NextResponse.json(JSON.parse(await response.text()));

    // Clear all other auth cookies to ensure only one session
    const clearOptions = getClearCookieOptions();
    nextResponse.cookies.set(AUTH_COOKIE_NAMES.USER, '', clearOptions);
    nextResponse.cookies.set(AUTH_COOKIE_NAMES.SUPPLIER, '', clearOptions);
    nextResponse.cookies.set(AUTH_COOKIE_NAMES.ADMIN, '', clearOptions);

    // Set the new cookie if token is available
    if (result.token && result.cookieName) {
      const cookieOptions = getAuthCookieOptions();
      nextResponse.cookies.set(result.cookieName, result.token, cookieOptions);
    }

    return nextResponse;
  } catch (error) {
    console.error('Login API error:', error);
    return createErrorResponse(
      AUTH_ERROR_MESSAGES.INVALID_CREDENTIALS,
      401
    );
  }
}
