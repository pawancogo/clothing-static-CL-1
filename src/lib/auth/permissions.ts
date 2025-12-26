// RBAC Permission Checking Utilities
// Handles role-based access control and permission checking

import { prisma } from '@/lib/db/prisma';
import { isAdminRole } from './roles';

/**
 * Check if user has permission for a resource/action
 */
export async function hasPermission(
  userId: string,
  resource: string,
  action: string,
  organizationId?: string | null
): Promise<boolean> {
  // Get user's roles in the organization
  const userRoles = await prisma.organizationUser.findMany({
    where: {
      userId,
      organizationId: organizationId || undefined,
      status: 'ACTIVE',
    },
    include: {
      role: {
        include: {
          permissions: {
            include: {
              permission: true,
            },
          },
        },
      },
    },
  });

  // Check if any role has the required permission
  for (const userRole of userRoles) {
    const hasAccess = userRole.role.permissions.some(
      (rp) =>
        rp.permission.resource === resource &&
        rp.permission.action === action
    );

    if (hasAccess) {
      return true;
    }
  }

  // Admin always has access (if checking platform-level)
  if (!organizationId) {
    const userIsAdmin = userRoles.some(
      (ur) => isAdminRole(ur.role.slug)
    );

    if (userIsAdmin) {
      return true;
    }
  }

  return false;
}

/**
 * Get user's roles in an organization
 */
export async function getUserRoles(
  userId: string,
  organizationId?: string | null
): Promise<string[]> {
  const userRoles = await prisma.organizationUser.findMany({
    where: {
      userId,
      organizationId: organizationId || undefined,
      status: 'ACTIVE',
    },
    include: {
      role: true,
    },
  });

  return userRoles.map((ur) => ur.role.slug);
}

/**
 * Check if user is admin
 */
export async function isAdmin(userId: string): Promise<boolean> {
  const roles = await getUserRoles(userId);
  return roles.some(isAdminRole);
}

/**
 * Get user's primary organization ID
 */
export async function getOrganizationId(
  userId: string
): Promise<string | null> {
  const orgUser = await prisma.organizationUser.findFirst({
    where: {
      userId,
      status: 'ACTIVE',
    },
    include: {
      organization: true,
    },
    orderBy: {
      joinedAt: 'asc', // First organization joined
    },
  });

  return orgUser?.organizationId || null;
}

/**
 * Get all user's organizations
 */
export async function getUserOrganizations(userId: string) {
  return await prisma.organizationUser.findMany({
    where: {
      userId,
      status: 'ACTIVE',
    },
    include: {
      organization: true,
      role: true,
    },
  });
}

/**
 * Check if user can access an organization
 */
export async function canAccessOrganization(
  userId: string,
  organizationId: string
): Promise<boolean> {
  const orgUser = await prisma.organizationUser.findFirst({
    where: {
      userId,
      organizationId,
      status: 'ACTIVE',
    },
  });

  return !!orgUser;
}

/**
 * Get user's permissions (for platform-level admin access)
 */
export async function getUserPermissions(userId: string): Promise<Array<{ resource: string; action: string }>> {
  // Get user's roles in platform organization
  const platformOrg = await prisma.organization.findUnique({
    where: { slug: 'platform' },
  });

  if (!platformOrg) {
    return [];
  }

  const userRoles = await prisma.organizationUser.findMany({
    where: {
      userId,
      organizationId: platformOrg.id,
      status: 'ACTIVE',
    },
    include: {
      role: {
        include: {
          permissions: {
            include: {
              permission: true,
            },
          },
        },
      },
    },
  });

  // Collect all unique permissions
  const permissionsMap = new Map<string, { resource: string; action: string }>();
  
  for (const userRole of userRoles) {
    for (const rp of userRole.role.permissions) {
      const key = `${rp.permission.resource}:${rp.permission.action}`;
      if (!permissionsMap.has(key)) {
        permissionsMap.set(key, {
          resource: rp.permission.resource,
          action: rp.permission.action,
        });
      }
    }
  }

  return Array.from(permissionsMap.values());
}

