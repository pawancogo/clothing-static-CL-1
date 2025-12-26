// Authentication Middleware Utilities
// Helper functions for protecting API routes

import { NextRequest, NextResponse } from 'next/server';
import { getTokenFromRequest, verifyToken } from './jwt';
import { hasPermission, getOrganizationId } from './permissions';
import { userHasAdminRole } from './roles';
import { prisma } from '@/lib/db/prisma';

/**
 * Require authentication - returns user payload or error response
 */
export async function requireAuth(request: NextRequest) {
  // Get token from request
  const token = getTokenFromRequest(request);

  if (!token) {
    return NextResponse.json(
      { error: 'Unauthorized - Authentication required' },
      { status: 401 }
    );
  }

  // Verify token
  const payload = verifyToken(token);

  if (!payload) {
    return NextResponse.json(
      { error: 'Unauthorized - Invalid or expired token' },
      { status: 401 }
    );
  }

  return {
    user: {
      id: payload.userId,
      email: payload.email,
      name: payload.name,
      organizationId: payload.organizationId,
      roles: payload.roles,
      emailVerified: payload.emailVerified,
    },
  };
}

/**
 * Require specific permission - returns session or error response
 */
export async function requirePermission(
  request: NextRequest,
  resource: string,
  action: string
) {
  const auth = await requireAuth(request);

  if (auth instanceof NextResponse) {
    return auth; // Error response
  }

  const { user } = auth;
  const organizationId = user.organizationId || (await getOrganizationId(user.id)) || undefined;

  const hasAccess = await hasPermission(
    user.id,
    resource,
    action,
    organizationId
  );

  if (!hasAccess) {
    return NextResponse.json(
      {
        error: 'Forbidden - Insufficient permissions',
        required: `${resource}.${action}`,
      },
      { status: 403 }
    );
  }

  return { ...auth, organizationId };
}

/**
 * Require admin role
 */
export async function requireAdmin(request: NextRequest) {
  const auth = await requireAuth(request);

  if (auth instanceof NextResponse) {
    return auth;
  }

  const { user } = auth;
  const isUserAdmin = userHasAdminRole(user.roles);

  if (!isUserAdmin) {
    return NextResponse.json(
      { error: 'Forbidden - Admin access required' },
      { status: 403 }
    );
  }

  return auth;
}

/**
 * Require organization membership
 */
export async function requireOrganization(
  request: NextRequest,
  organizationId: string
) {
  const auth = await requireAuth(request);

  if (auth instanceof NextResponse) {
    return auth;
  }

  const { user } = auth;

  // Check if user belongs to the organization
  const userOrgs = await prisma.organizationUser.findFirst({
    where: {
      userId: user.id,
      organizationId,
      status: 'ACTIVE',
    },
  });

  if (!userOrgs) {
    return NextResponse.json(
      { error: 'Forbidden - Not a member of this organization' },
      { status: 403 }
    );
  }

  return { ...auth, organizationId };
}

