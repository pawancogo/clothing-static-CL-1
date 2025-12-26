/**
 * JWT Token Management
 * Custom JWT implementation for authentication
 */

import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/db/prisma';
import { getUserRoles, getOrganizationId } from './permissions';
import { getAuthTokenFromCookies } from './cookie-names';
import { JWT_CONFIG } from '@/constants/auth.constants';

const JWT_SECRET = process.env[JWT_CONFIG.SECRET_ENV_KEY] || process.env.JWT_SECRET || JWT_CONFIG.FALLBACK_SECRET;

export interface JWTPayload {
  userId: string;
  email: string;
  name: string | null;
  organizationId?: string;
  roles: string[];
  emailVerified: Date | null;
}

/**
 * Generate JWT token for user
 */
export async function generateToken(userId: string): Promise<string> {
  // Get user from database
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new Error('User not found');
  }

  // Get user's organization and roles
  const organizationId = await getOrganizationId(userId);
  const roles = await getUserRoles(userId, organizationId);

  const payload: JWTPayload = {
    userId: user.id,
    email: user.email,
    name: user.name,
    organizationId: organizationId || undefined,
    roles,
    emailVerified: user.emailVerified,
  };

  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_CONFIG.EXPIRES_IN,
  });
}

/**
 * Verify and decode JWT token
 */
export function verifyToken(token: string): JWTPayload | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as JWTPayload;
    return decoded;
  } catch (error) {
    return null;
  }
}

/**
 * Extract token from request headers
 */
export function getTokenFromRequest(request: Request): string | null {
  // Try Authorization header first
  const authHeader = request.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7);
  }

  // Try cookie (for browser requests) - check all cookie names
  const cookieHeader = request.headers.get('cookie');
  if (cookieHeader) {
    return getAuthTokenFromCookies(cookieHeader);
  }

  return null;
}
