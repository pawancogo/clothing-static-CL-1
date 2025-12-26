/**
 * Cookie Name Management
 * Different cookie names for different user types to avoid conflicts
 */

import { userHasSupplierRole, userHasAdminRole } from './roles';
import { AUTH_COOKIE_NAMES, COOKIE_CONFIG } from '@/constants/auth.constants';

// Re-export for backward compatibility
export const COOKIE_NAMES = AUTH_COOKIE_NAMES;

/**
 * Get the appropriate cookie name based on user roles
 */
export function getAuthCookieName(roles?: string[] | null): string {
  if (roles && userHasAdminRole(roles)) {
    return COOKIE_NAMES.ADMIN;
  }
  if (roles && userHasSupplierRole(roles)) {
    return COOKIE_NAMES.SUPPLIER;
  }
  return COOKIE_NAMES.USER;
}

/**
 * Try to get auth token from any cookie (user, supplier, or admin)
 */
export function getAllAuthCookies(cookieHeader: string | null): Record<string, string | null> {
  if (!cookieHeader) return {};
  
  const cookies = cookieHeader.split(';').reduce((acc, cookie) => {
    const [key, value] = cookie.trim().split('=');
    if (key && value) {
      acc[key.trim()] = value;
    }
    return acc;
  }, {} as Record<string, string>);

  return {
    user: cookies[COOKIE_NAMES.USER] || null,
    supplier: cookies[COOKIE_NAMES.SUPPLIER] || null,
    admin: cookies[COOKIE_NAMES.ADMIN] || null,
  };
}

/**
 * Get auth token from any available cookie
 */
export function getAuthTokenFromCookies(cookieHeader: string | null): string | null {
  const cookies = getAllAuthCookies(cookieHeader);
  // Priority: admin > supplier > user
  return cookies.admin || cookies.supplier || cookies.user || null;
}

/**
 * Get cookie options for setting auth token
 */
export function getAuthCookieOptions() {
  return {
    httpOnly: COOKIE_CONFIG.HTTP_ONLY,
    secure: COOKIE_CONFIG.SECURE,
    sameSite: COOKIE_CONFIG.SAME_SITE,
    maxAge: COOKIE_CONFIG.MAX_AGE,
    path: COOKIE_CONFIG.PATH,
  };
}

/**
 * Get cookie options for clearing auth cookies
 */
export function getClearCookieOptions() {
  return {
    httpOnly: COOKIE_CONFIG.HTTP_ONLY,
    secure: COOKIE_CONFIG.SECURE,
    sameSite: COOKIE_CONFIG.SAME_SITE,
    maxAge: 0,
    path: COOKIE_CONFIG.PATH,
  };
}

