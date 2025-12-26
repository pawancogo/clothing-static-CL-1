import { ADMIN_NAV_GROUPS, AdminNavGroup, AdminNavItem } from './nav-items';
import { AdminUserSummary } from './types';
import { userHasAdminRole } from '@/lib/auth/roles';

function hasAccess(
  item: AdminNavItem | AdminNavGroup,
  user: AdminUserSummary
): boolean {
  // Admin role always has access
  if (userHasAdminRole(user.roles)) {
    return true;
  }

  // If item has specific roles, check membership
  if (item.roles && item.roles.length > 0) {
    return item.roles.some((role) => user.roles?.includes(role));
  }

  // If item requires permission, ensure user has it
  if (item.permission) {
    return (
      user.permissions?.some(
        (permission) =>
          permission.resource === item.permission!.resource &&
          permission.action === item.permission!.action
      ) ?? false
    );
  }

  return true;
}

export function getAccessibleNavGroups(user: AdminUserSummary): AdminNavGroup[] {
  return ADMIN_NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => hasAccess(item, user)),
  })).filter((group) => group.items.length > 0 && hasAccess(group, user));
}

export function getAccessibleNavItems(user: AdminUserSummary): AdminNavItem[] {
  return getAccessibleNavGroups(user).flatMap((group) => group.items);
}

